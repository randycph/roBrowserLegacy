import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import EquipLocation from 'DB/Items/EquipmentLocation.js';
import ItemType from 'DB/Items/ItemType.js';
import Inventory from 'UI/Components/Inventory/Inventory.js';
import ItemInfo from 'UI/Components/ItemInfo/ItemInfo.js';
import WinStats from 'UI/Components/WinStats/WinStats.js';
import html from 'UI/Components/Equipment/EquipmentV4/EquipmentV4.html?raw';
import { getEquipmentCategory, setupEquipmentPanel } from 'UI/Components/Equipment/EquipmentPanel.js';

vi.mock('Core/Client.js', () => ({ default: { loadFile: vi.fn() } }));
vi.mock('DB/DBManager.js', () => ({
	default: { getItemName: item => item.name, getItemInfo: () => ({}), INTERFACE_PATH: '' }
}));
vi.mock('Network/PacketVerManager.js', () => ({ default: { value: 20220406 } }));
vi.mock('UI/Components/Inventory/Inventory.js', () => ({
	default: { list: [], getItemByIndex: vi.fn(index => Inventory.list.find(item => item.index === index)) }
}));
vi.mock('UI/Components/ItemInfo/ItemInfo.js', () => ({
	default: {
		append: vi.fn(), remove: vi.fn(), focus: vi.fn(), setItem: vi.fn(),
		setEquipmentAction: vi.fn(), getEquipmentAction: vi.fn()
	}
}));
vi.mock('UI/Components/WinStats/WinStats.js', () => ({ default: { getEquipmentStats: vi.fn() } }));
vi.mock('UI/Components/BasicInfo/BasicInfo.js', () => ({ default: { base_exp: 495, base_exp_next: 1000 } }));
vi.mock('DB/Monsters/MonsterTable.js', () => ({ default: { 1: 'Baby Ranger' } }));
vi.mock('Engine/SessionStorage.js', () => ({ default: { Entity: { job: 1, display: { name: 'Ryok' }, clevel: 114 } } }));

function makeItem(index, type, location = 0, props = {}) {
	return { index, ITID: 101, name: 'Equipment', type, location, IsIdentified: 1, ...props };
}

describe('Equipment panel', () => {
	let root;
	let component;
	let panel;

	beforeEach(() => {
		vi.clearAllMocks();
		vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener: vi.fn() }));
		root = document.createElement('div').attachShadow({ mode: 'open' });
		root.innerHTML = html;
		component = {
			name: 'EquipmentV4', getRoot: () => root, getEquippedItem: vi.fn(), hasPendingEquipmentChange: vi.fn(),
			requestEquipmentChange: vi.fn()
		};
		Inventory.list = [
			makeItem(1, ItemType.WEAPON), makeItem(2, ItemType.WEAPON), makeItem(3, ItemType.ARMOR, EquipLocation.GARMENT),
			makeItem(4, ItemType.HEALING)
		];
		panel = setupEquipmentPanel(component);
	});

	afterEach(() => vi.unstubAllGlobals());

	it('categorizes existing game item types and normal and costume equipment masks', () => {
		expect(getEquipmentCategory(makeItem(1, ItemType.WEAPON))).toBe('weapon');
		expect(getEquipmentCategory(makeItem(1, ItemType.ARMOR, EquipLocation.SHIELD))).toBe('armor');
		expect(getEquipmentCategory(makeItem(1, ItemType.SHADOWGEAR, EquipLocation.SHADOW_R_ACCESSORY_SHADOW))).toBe('accessory');
		expect(getEquipmentCategory(makeItem(1, ItemType.ARMOR, EquipLocation.COSTUME_ROBE))).toBe('garment');
		expect(getEquipmentCategory(makeItem(1, ItemType.AMMO))).toBe('other');
		expect(getEquipmentCategory(makeItem(1, ItemType.HEALING))).toBeNull();
	});

	it('shows the shared profile, eight combat totals, and a five-column inventory worth of cells', () => {
		WinStats.getEquipmentStats.mockReturnValue({ battle: [['ATK', '202 + 29']] });
		panel.update();
		expect(root.querySelector('.character-name').textContent).toBe('Ryok');
		expect(root.querySelector('[data-exp="base"] .exp-value').textContent).toBe('49.5%');
		expect(root.querySelectorAll('.equipment-stat-row')).toHaveLength(8);
		expect(root.querySelector('[data-stat="ATK"]').textContent).toBe('202 + 29');
		expect(root.querySelectorAll('.equipment-inventory-grid > *')).toHaveLength(25);
		expect(root.getElementById('tabs').hidden).toBe(true);
	});

	it('filters without changing inventory order or displaying stale entries for empty categories', () => {
		panel.update();
		const indexes = () => [...root.querySelectorAll('.equipment-inventory-item')].map(button => Number(button.dataset.index));
		expect(indexes()).toEqual([1, 2, 3]);
		root.querySelector('[data-filter="weapon"]').click();
		expect(indexes()).toEqual([1, 2]);
		root.querySelector('[data-filter="accessory"]').click();
		expect(indexes()).toEqual([]);
		root.querySelector('[data-filter="all"]').click();
		expect(indexes()).toEqual([1, 2, 3]);
		expect(Inventory.list.map(item => item.index)).toEqual([1, 2, 3, 4]);
	});

	it('opens the existing item details and passes the selected inventory instance to equip', () => {
		panel.update();
		root.querySelector('.equipment-inventory-item[data-index="2"]').click();
		expect(ItemInfo.setItem).toHaveBeenCalledWith(Inventory.list[1]);
		const [action] = ItemInfo.setEquipmentAction.mock.lastCall;
		expect(action.label).toBe('Equip');
		expect(action.disabled).toBe(false);
		action.request();
		expect(component.requestEquipmentChange).toHaveBeenCalledWith(2, false);
	});

	it('uses the equipped instance for unequip and disables actions while a request is pending', () => {
		const item = makeItem(5, ItemType.ARMOR);
		component.getEquippedItem.mockReturnValue(item);
		component.hasPendingEquipmentChange.mockReturnValue(true);
		panel.select(5, true);
		expect(ItemInfo.setItem).toHaveBeenCalledWith(item);
		const [action] = ItemInfo.setEquipmentAction.mock.lastCall;
		expect(action.label).toBe('Unequip');
		expect(action.disabled).toBe(true);
		ItemInfo.getEquipmentAction.mockReturnValue(action);
		panel.updateRequest(5, true, false, 'Declined');
		expect(ItemInfo.setEquipmentAction).toHaveBeenLastCalledWith(expect.objectContaining({ disabled: false }), 'Declined');
		panel.updateRequest(5, true, true, '');
		expect(ItemInfo.remove).toHaveBeenCalledOnce();
	});
});
