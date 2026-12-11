import { describe, expect, it } from 'vitest';
import HatTable from 'DB/Items/HatTable.js';
import ItemTable from 'DB/Items/ItemTable.js';

const names = ['akatsuki_hat', 'ash_cap', 'raikage_hat', 'kazekage_hat', 'chopper_hat', 'law_hat'];

describe('custom hat mappings', () => {
	it.each(names)('%s maps its item to the correct appearance and resource', (name) => {
		const index = names.indexOf(name);
		const item = ItemTable[990007 + index];
		const view = 30006 + index;
		expect(item.ClassNum).toBe(view);
		expect(item.identifiedResourceName).toBe(name);
		expect(item.costume).toBe(true);
		expect(item.slotCount).toBe(0);
		expect(HatTable[view]).toBe(`_${name}`);
	});
});
