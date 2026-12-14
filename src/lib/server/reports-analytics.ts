import { db } from '$lib/server/db';

export const ANALYTICS_DEFAULT_DAYS = 7;
export const ANALYTICS_MIN_DAYS = 1;
export const ANALYTICS_MAX_DAYS = 365;
const TOP_ITEMS_LIMIT = 10;
const MAX_TEST_RUNS = 1000;
const FLAKY_TEST_MIN_FAILURE_RATE = 10;
const FLAKY_TEST_MAX_FAILURE_RATE = 90;
const PROBLEM_SCORE_FAILURE_WEIGHT = 2;

export type ReportsAnalytics = {
	stats: {
		totalTestRuns: number;
		completedTestRuns: number;
		totalTests: number;
		passedTests: number;
		failedTests: number;
		passRate: number;
		avgTestDuration: number;
	};
	runsOverTime: Array<{ date: string; total: number; passed: number; failed: number }>;
	problematicTests: Array<{
		id: string;
		title: string;
		totalRuns: number;
		failures: number;
		retries: number;
		failureRate: number;
		problemScore: number;
	}>;
	slowestTests: Array<{
		id: string;
		title: string;
		avgDuration: number;
		maxDuration: number;
		count: number;
	}>;
	flakyTests: Array<{
		id: string;
		title: string;
		totalRuns: number;
		failures: number;
		retries: number;
		failureRate: number;
		problemScore: number;
	}>;
	dateRange: {
		start: string;
		end: string;
		days: number;
	};
};

export function clampAnalyticsDays(daysParam: string | null | undefined): number {
	const parsed = daysParam ? parseInt(daysParam, 10) : ANALYTICS_DEFAULT_DAYS;
	const days = Number.isFinite(parsed) ? parsed : ANALYTICS_DEFAULT_DAYS;
	return Math.min(Math.max(days, ANALYTICS_MIN_DAYS), ANALYTICS_MAX_DAYS);
}

function emptyAnalytics(startDate: Date, endDate: Date, days: number): ReportsAnalytics {
	return {
		stats: {
			totalTestRuns: 0,
			completedTestRuns: 0,
			totalTests: 0,
			passedTests: 0,
			failedTests: 0,
			passRate: 0,
			avgTestDuration: 0
		},
		runsOverTime: [],
		problematicTests: [],
		slowestTests: [],
		flakyTests: [],
		dateRange: {
			start: startDate.toISOString(),
			end: endDate.toISOString(),
			days
		}
	};
}

/**
 * Reports dashboard analytics without hydrating nested result graphs.
 * Uses slim run rows + groupBy aggregates for status / case metrics.
 */
export async function getReportsAnalytics(
	projectId: string,
	days: number
): Promise<ReportsAnalytics> {
	const endDate = new Date();
	const startDate = new Date();
	startDate.setDate(startDate.getDate() - days);

	const testRuns = await db.testRun.findMany({
		where: {
			projectId,
			createdAt: { gte: startDate }
		},
		select: {
			id: true,
			status: true,
			createdAt: true
		},
		orderBy: { createdAt: 'asc' },
		take: MAX_TEST_RUNS
	});

	if (testRuns.length === 0) {
		return emptyAnalytics(startDate, endDate, days);
	}

	const testRunIds = testRuns.map((run) => run.id);

	const [runStatusGroups, caseStatusGroups, retryGroups] = await Promise.all([
		db.testResult.groupBy({
			by: ['testRunId', 'status'],
			where: { testRunId: { in: testRunIds } },
			_count: true
		}),
		db.testResult.groupBy({
			by: ['testCaseId', 'status'],
			where: {
				testRunId: { in: testRunIds },
				executedAt: { gte: startDate }
			},
			_count: true,
			_avg: { duration: true },
			_max: { duration: true }
		}),
		db.testResult.groupBy({
			by: ['testCaseId'],
			where: {
				testRunId: { in: testRunIds },
				executedAt: { gte: startDate },
				retry: { gt: 0 }
			},
			_count: true
		})
	]);

	const statusByRun = new Map<string, { passed: number; failed: number }>();
	for (const row of runStatusGroups) {
		const entry = statusByRun.get(row.testRunId) || { passed: 0, failed: 0 };
		if (row.status === 'PASSED') entry.passed += row._count;
		if (row.status === 'FAILED') entry.failed += row._count;
		statusByRun.set(row.testRunId, entry);
	}

	const runsByDay = new Map<
		string,
		{ date: string; total: number; passed: number; failed: number }
	>();
	for (const run of testRuns) {
		const dateKey = run.createdAt.toISOString().split('T')[0];
		if (!runsByDay.has(dateKey)) {
			runsByDay.set(dateKey, { date: dateKey, total: 0, passed: 0, failed: 0 });
		}
		const day = runsByDay.get(dateKey)!;
		day.total++;
		const counts = statusByRun.get(run.id) || { passed: 0, failed: 0 };
		if (counts.passed > 0 && counts.failed === 0) {
			day.passed++;
		} else if (counts.failed > 0) {
			day.failed++;
		}
	}

	type CaseAgg = {
		id: string;
		totalRuns: number;
		failures: number;
		retries: number;
		durationSum: number;
		durationCount: number;
		maxDuration: number;
	};
	const caseAggs = new Map<string, CaseAgg>();

	for (const row of caseStatusGroups) {
		const existing = caseAggs.get(row.testCaseId) || {
			id: row.testCaseId,
			totalRuns: 0,
			failures: 0,
			retries: 0,
			durationSum: 0,
			durationCount: 0,
			maxDuration: 0
		};
		existing.totalRuns += row._count;
		if (row.status === 'FAILED') {
			existing.failures += row._count;
		}
		if (row._avg.duration != null) {
			existing.durationSum += row._avg.duration * row._count;
			existing.durationCount += row._count;
		}
		if (row._max.duration != null) {
			existing.maxDuration = Math.max(existing.maxDuration, row._max.duration);
		}
		caseAggs.set(row.testCaseId, existing);
	}

	for (const row of retryGroups) {
		const existing = caseAggs.get(row.testCaseId);
		if (existing) {
			existing.retries = row._count;
		} else {
			caseAggs.set(row.testCaseId, {
				id: row.testCaseId,
				totalRuns: 0,
				failures: 0,
				retries: row._count,
				durationSum: 0,
				durationCount: 0,
				maxDuration: 0
			});
		}
	}

	const caseStats = Array.from(caseAggs.values()).map((agg) => {
		const failureRate = agg.totalRuns > 0 ? (agg.failures / agg.totalRuns) * 100 : 0;
		const problemScore = agg.failures * PROBLEM_SCORE_FAILURE_WEIGHT + agg.retries;
		const avgDuration = agg.durationCount > 0 ? agg.durationSum / agg.durationCount : 0;
		return {
			id: agg.id,
			totalRuns: agg.totalRuns,
			failures: agg.failures,
			retries: agg.retries,
			failureRate,
			problemScore,
			avgDuration,
			maxDuration: agg.maxDuration,
			count: agg.durationCount
		};
	});

	const problematicSorted = caseStats
		.filter((t) => t.problemScore > 0)
		.sort((a, b) => b.problemScore - a.problemScore)
		.slice(0, TOP_ITEMS_LIMIT);

	const slowestSorted = caseStats
		.filter((t) => t.count > 0)
		.sort((a, b) => b.avgDuration - a.avgDuration)
		.slice(0, TOP_ITEMS_LIMIT);

	const flakySorted = caseStats
		.filter((t) => {
			const passes = t.totalRuns - t.failures;
			return (
				passes > 0 &&
				t.failures > 0 &&
				t.failureRate < FLAKY_TEST_MAX_FAILURE_RATE &&
				t.failureRate > FLAKY_TEST_MIN_FAILURE_RATE
			);
		})
		.sort((a, b) => Math.abs(50 - a.failureRate) - Math.abs(50 - b.failureRate))
		.slice(0, TOP_ITEMS_LIMIT);

	const titleIds = [
		...new Set([
			...problematicSorted.map((t) => t.id),
			...slowestSorted.map((t) => t.id),
			...flakySorted.map((t) => t.id)
		])
	];

	const titles =
		titleIds.length > 0
			? await db.testCase.findMany({
					where: { id: { in: titleIds } },
					select: { id: true, title: true }
				})
			: [];
	const titleById = new Map(titles.map((t) => [t.id, t.title]));

	const withTitle = <T extends { id: string }>(rows: T[]) =>
		rows.map((row) => ({
			...row,
			title: titleById.get(row.id) || 'Unknown test'
		}));

	let totalTests = 0;
	let passedTests = 0;
	let failedTests = 0;
	let blockedTests = 0;
	let durationSum = 0;
	let durationCount = 0;

	for (const row of caseStatusGroups) {
		totalTests += row._count;
		if (row.status === 'PASSED') passedTests += row._count;
		if (row.status === 'FAILED') failedTests += row._count;
		if (row.status === 'BLOCKED') blockedTests += row._count;
		if (row._avg.duration != null) {
			durationSum += row._avg.duration * row._count;
			durationCount += row._count;
		}
	}

	const executedTests = passedTests + failedTests + blockedTests;
	const passRate = executedTests > 0 ? (passedTests / executedTests) * 100 : 0;
	const avgTestDuration = durationCount > 0 ? durationSum / durationCount : 0;

	return {
		stats: {
			totalTestRuns: testRuns.length,
			completedTestRuns: testRuns.filter((r) => r.status === 'COMPLETED').length,
			totalTests,
			passedTests,
			failedTests,
			passRate,
			avgTestDuration
		},
		runsOverTime: Array.from(runsByDay.values()),
		problematicTests: withTitle(problematicSorted).map(
			({ id, title, totalRuns, failures, retries, failureRate, problemScore }) => ({
				id,
				title,
				totalRuns,
				failures,
				retries,
				failureRate,
				problemScore
			})
		),
		slowestTests: withTitle(slowestSorted).map(
			({ id, title, avgDuration, maxDuration, count }) => ({
				id,
				title,
				avgDuration,
				maxDuration,
				count
			})
		),
		flakyTests: withTitle(flakySorted).map(
			({ id, title, totalRuns, failures, retries, failureRate, problemScore }) => ({
				id,
				title,
				totalRuns,
				failures,
				retries,
				failureRate,
				problemScore
			})
		),
		dateRange: {
			start: startDate.toISOString(),
			end: endDate.toISOString(),
			days
		}
	};
}
