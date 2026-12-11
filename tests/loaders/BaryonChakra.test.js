import { readFileSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import SPR from 'Loaders/Sprite.js';
import ACT from 'Loaders/Action.js';
import RobeTable from 'DB/Items/RobeTable.js';
import ItemTable from 'DB/Items/ItemTable.js';

function readBuffer(path) {
	const data = readFileSync(path);
	const bytes = new Uint8Array(data.length);
	bytes.set(data);
	return bytes.buffer;
}

describe('Baryon garment assets', () => {
	it('loads ten matching effect frames with Bankai timing', () => {
		const base = resolve(process.cwd(), '../english-overlay/data/sprite/rf_effects/baryon_chakra_v1');
		const sprite = new SPR(readBuffer(`${base}.spr`));
		const action = new ACT(readBuffer(`${base}.act`));
		expect(sprite.frames).toHaveLength(10);
		expect(action.actions).toHaveLength(1);
		expect(action.actions[0].animations).toHaveLength(10);
		expect(action.actions[0].delay).toBeCloseTo(130);
	});

	it('preserves valid frame references and ACTs for every Bankai job sprite', () => {
		const base = resolve(process.cwd(), '../english-overlay/data/sprite/rf_costumes/ichigo_shadow_v2');
		const target = resolve(process.cwd(), '../english-overlay/data/sprite/·Îºê/baryon_cloak');
		let checked = 0;
		for (const species of ['human', 'doram']) {
			for (const sex of ['b3b2', 'bfa9']) {
				const directory = resolve(base, species, sex);
				for (const filename of readdirSync(directory).filter(name => name.endsWith('.act'))) {
					const hex = filename.slice(0, -4);
					const job = Buffer.from(hex, 'hex').toString('latin1');
					const sexName = Buffer.from(sex, 'hex').toString('latin1');
					const output = resolve(target, sexName, `${job}_${sexName}`);
					const original = readFileSync(resolve(directory, filename));
					expect(readFileSync(`${output}.act`).equals(original)).toBe(true);
					const sprite = readFileSync(`${output}.spr`);
					const frameCount = sprite.readUInt16LE(4);
					const action = new ACT(readBuffer(`${output}.act`));
					for (const group of action.actions) {
						for (const animation of group.animations) {
							for (const layer of animation.layers) {
								if (layer.index >= 0) {
									expect(layer.index).toBeLessThan(frameCount);
								}
							}
						}
					}
					checked += 1;
				}
			}
		}
		expect(checked).toBe(234);
	}, 30000);

	it('maps the garment and item to the same appearance', () => {
		expect(RobeTable[30012]).toBe('baryon_cloak');
		expect(ItemTable[990013].ClassNum).toBe(30012);
	});
});
