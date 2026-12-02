// Group skills into rows of at most three. Only prerequisites from the
// selected job group become connections. The details pane lists the rest.
export function layoutSkillTree(ids, getRequirements) {
	const visible = new Set(ids);
	const prerequisites = new Map();
	for (const id of ids) {
		prerequisites.set(id, [...new Set(getRequirements(id).map(([parent]) => Number(parent)))]
			.filter(parent => visible.has(parent) && parent !== id));
	}

	const ranks = new Map();
	let remaining = ids.slice();
	while (remaining.length) {
		const ready = remaining.filter(id => prerequisites.get(id).every(parent => ranks.has(parent)));
		if (!ready.length) break;
		for (const id of ready) {
			ranks.set(id, Math.max(0, ...prerequisites.get(id).map(parent => ranks.get(parent) + 1)));
		}
		remaining = remaining.filter(id => !ranks.has(id));
	}

	const rows = [];
	const edges = [];
	const levels = new Map();
	for (const [id, rank] of ranks) {
		if (!levels.has(rank)) levels.set(rank, []);
		levels.get(rank).push(id);
		for (const prerequisite of prerequisites.get(id)) edges.push([prerequisite, id]);
	}
	for (const level of [...levels.values(), remaining]) {
		for (let i = 0; i < level.length; i += 3) rows.push(level.slice(i, i + 3));
	}
	return { rows, edges };
}
