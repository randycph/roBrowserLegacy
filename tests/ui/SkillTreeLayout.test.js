import { describe, expect, it } from 'vitest';
import { layoutSkillTree } from 'UI/Components/SkillList/SkillTreeLayout.js';

describe('skill tree layout', () => {
	it('places visible prerequisites above dependent skills and ignores other job groups', () => {
		const required = {
			12: [[11, 3]],
			13: [[11, 3], [99, 2]],
			14: [[12, 2], [13, 1], [12, 2]]
		};
		expect(layoutSkillTree([14, 13, 11, 12], id => required[id] ?? [])).toEqual({
			rows: [[11], [13, 12], [14]],
			edges: [[11, 13], [11, 12], [12, 14], [13, 14]]
		});
	});

	it('keeps all cards visible when data has a cycle and wraps wide rows', () => {
		const required = { 5: [[6, 1]], 6: [[5, 1]] };
		expect(layoutSkillTree([1, 2, 3, 4, 5, 6], id => required[id] ?? [])).toEqual({
			rows: [[1, 2, 3], [4], [5, 6]],
			edges: []
		});
	});
});
