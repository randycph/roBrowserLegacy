import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import SPR from 'Loaders/Sprite.js';
import ACT from 'Loaders/Action.js';

const root = resolve(process.cwd(), '../artwork/six-hats/generated');
const reference = resolve(process.cwd(), '../artwork/hokage-hat/generated');
const hats = ['akatsuki_hat', 'ash_cap', 'raikage_hat', 'kazekage_hat', 'chopper_hat', 'law_hat'];

function arrayBuffer(path) {
	const data = readFileSync(path);
	const copy = new Uint8Array(data.length);
	copy.set(data);
	return copy.buffer;
}

describe('custom hat sprite assets', () => {
	it.each(hats)('%s matches the Hokage frame layout and actions', name => {
		const sprite = new SPR(arrayBuffer(resolve(root, name, 'hat.spr')));
		expect(sprite.rgba_count).toBe(5);
		expect(sprite.frames.map(frame => [frame.width, frame.height])).toEqual(Array(5).fill([38, 34]));
		for (const sex of ['male', 'female']) {
			const actionPath = resolve(root, name, `${sex}.act`);
			expect(readFileSync(actionPath).equals(readFileSync(resolve(reference, `${sex}.act`)))).toBe(true);
			const action = new ACT(arrayBuffer(actionPath));
			expect(action.actions.length).toBeGreaterThan(0);
		}
	});
});
