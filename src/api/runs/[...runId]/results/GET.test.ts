import { describe, expect, it } from 'vitest';
import { Query } from './GET';

describe('run results GET Query', () => {
	it('defaults to page size 50 with max 200', () => {
		const parsed = Query.parse({});
		expect(parsed.page).toBe(1);
		expect(parsed.limit).toBe(50);

		expect(() => Query.parse({ limit: '201' })).toThrow();
		expect(Query.parse({ limit: '200' }).limit).toBe(200);
	});

	it('accepts include and resultId for lazy detail fetches', () => {
		const parsed = Query.parse({
			include: 'attachments,steps',
			resultId: 'tr_123'
		});
		expect(parsed.include).toBe('attachments,steps');
		expect(parsed.resultId).toBe('tr_123');
	});
});
