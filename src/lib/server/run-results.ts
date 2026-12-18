import { db } from '$lib/server/db';
import { serializeDates } from '$lib/utils/date';
import { testResultStepsSelect } from '$lib/server/test-result-steps-select';

export type RunResultsQuery = {
	page?: number;
	limit?: number;
	search?: string;
	status?: string;
	priority?: string;
	type?: string;
	include?: string;
	resultId?: string;
};

export type RunResultsPagination = {
	page: number;
	limit: number;
	total: number;
	totalPages: number;
};

const suitePathSelect = {
	id: true,
	name: true,
	parent: {
		select: {
			id: true,
			name: true,
			parent: {
				select: {
					id: true,
					name: true,
					parent: {
						select: {
							id: true,
							name: true,
							parent: {
								select: {
									id: true,
									name: true
								}
							}
						}
					}
				}
			}
		}
	}
} as const;

function parseInclude(include?: string) {
	const includeSet = new Set(
		(include || '')
			.split(',')
			.map((s) => s.trim())
			.filter(Boolean)
	);
	return {
		includeAttachments: includeSet.has('attachments'),
		includeSteps: includeSet.has('steps')
	};
}

function buildSuitePath(suite: { id: string; name: string; parent?: unknown } | null | undefined) {
	const suitePath: { id: string; name: string }[] = [];
	let currentSuite: any = suite;
	while (currentSuite) {
		suitePath.unshift({ id: currentSuite.id, name: currentSuite.name });
		currentSuite = currentSuite.parent;
	}
	return suitePath;
}

/**
 * Paginated test results for a run.
 * Default list omits large TEXT columns; pass resultId and/or include=attachments,steps for detail.
 */
export async function getRunResultsForRun(
	runId: string,
	query: RunResultsQuery = {}
): Promise<{
	testResults: any[];
	pagination: RunResultsPagination;
}> {
	const page = Math.max(1, query.page ?? 1);
	const limit = Math.min(200, Math.max(1, query.limit ?? 50));
	const skip = (page - 1) * limit;
	const { includeAttachments, includeSteps } = parseInclude(query.include);
	const includeDetailFields = Boolean(query.resultId) || includeAttachments || includeSteps;

	const where: Record<string, unknown> = {
		testRunId: runId
	};

	if (query.resultId) {
		where.id = query.resultId;
	}

	if (query.status) {
		where.status = query.status;
	}

	const testCaseWhere: Record<string, unknown> = {};

	if (query.search) {
		testCaseWhere.title = { contains: query.search, mode: 'insensitive' };
	}

	if (query.priority) {
		testCaseWhere.priority = query.priority;
	}

	if (query.type) {
		testCaseWhere.type = query.type;
	}

	if (Object.keys(testCaseWhere).length > 0) {
		where.testCase = testCaseWhere;
	}

	const listSelect = {
		id: true,
		testCaseId: true,
		testRunId: true,
		status: true,
		fullTitle: true,
		comment: true,
		duration: true,
		retry: true,
		projectName: true,
		executedBy: true,
		executedAt: true,
		createdAt: true,
		updatedAt: true,
		testCase: {
			select: {
				id: true,
				title: true,
				priority: true,
				type: true,
				automationStatus: true,
				suite: { select: suitePathSelect }
			}
		},
		executor: {
			select: {
				id: true,
				firstName: true,
				lastName: true,
				email: true
			}
		},
		_count: {
			select: {
				attachments: true,
				steps: true
			}
		}
	} as const;

	const detailSelect = {
		...listSelect,
		stackTrace: true,
		errorMessage: true,
		errorSnippet: true,
		errorLocation: true,
		testCase: {
			select: {
				...listSelect.testCase.select,
				description: true
			}
		},
		...(includeAttachments
			? {
					attachments: {
						select: {
							id: true,
							filename: true,
							originalName: true,
							mimeType: true,
							url: true,
							size: true,
							createdAt: true
						},
						orderBy: { createdAt: 'asc' as const }
					}
				}
			: {}),
		...(includeSteps ? { steps: testResultStepsSelect } : {})
	};

	const [total, testResults] = await Promise.all([
		db.testResult.count({ where }),
		db.testResult.findMany({
			where,
			skip,
			take: limit,
			orderBy: { executedAt: 'desc' },
			select: includeDetailFields ? detailSelect : listSelect
		})
	]);

	const resultsWithSuitePath = testResults.map((result) => {
		const testCase = result.testCase as {
			id: string;
			title: string;
			priority: string;
			type: string;
			automationStatus: string;
			description?: string | null;
			suite?: { id: string; name: string; parent?: unknown } | null;
		};
		const { suite, description, ...testCaseRest } = testCase;
		const detail = result as typeof result & {
			stackTrace?: string | null;
			errorMessage?: string | null;
			errorSnippet?: string | null;
			errorLocation?: unknown;
		};

		return {
			...result,
			stackTrace: includeDetailFields ? (detail.stackTrace ?? null) : null,
			errorMessage: includeDetailFields ? (detail.errorMessage ?? null) : null,
			errorSnippet: includeDetailFields ? (detail.errorSnippet ?? null) : null,
			errorLocation: includeDetailFields ? (detail.errorLocation ?? null) : null,
			metadata: null,
			consoleOutput: null,
			testCase: {
				...testCaseRest,
				description: includeDetailFields ? (description ?? null) : null,
				suitePath: buildSuitePath(suite)
			}
		};
	});

	return {
		testResults: serializeDates(resultsWithSuitePath),
		pagination: {
			page,
			limit,
			total,
			totalPages: Math.ceil(total / limit)
		}
	};
}
