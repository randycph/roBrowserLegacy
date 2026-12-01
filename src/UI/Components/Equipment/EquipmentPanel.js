import Client from 'Core/Client.js';
import DB from 'DB/DBManager.js';
import EquipLocation from 'DB/Items/EquipmentLocation.js';
import ItemType from 'DB/Items/ItemType.js';
import PACKETVER from 'Network/PacketVerManager.js';
import Inventory from 'UI/Components/Inventory/Inventory.js';
import ItemInfo from 'UI/Components/ItemInfo/ItemInfo.js';
import WinStats from 'UI/Components/WinStats/WinStats.js';
import { renderCharacterHeader, renderCharacterProfile, updateCharacterProfile } from '../CharacterProfile.js';
import { RPG_WINDOW_LAYER } from '../RpgPanel.js';

const battle = ['ATK', 'MATK', 'DEF', 'MDEF', 'HIT', 'FLEE', 'CRIT', 'ASPD'];
const icons = {
	weapon: 'M4 20l5-5m-2-2 4 4m-1-2 9-9 1-3-3 1-9 9',
	armor: 'M8 4 3 7l3 5 2-1v9h8v-9l2 1 3-5-5-3c-2 3-6 3-8 0Z',
	garment: 'M9 4h6l4 16H5L9 4Zm2 0-1 13m4-13 1 13',
	accessory: 'M19 14a7 7 0 1 1-14 0 7 7 0 0 1 14 0ZM9 6l3-3 3 3',
	other: 'M4 20 18 6m0 0 2 1V4h-3l1 2ZM4 16l4 4',
	save: 'M4 3h13l3 3v15H4V3Zm4 0v6h8V3M8 21v-8h8v8',
	link: 'M10 8 8 6a3 3 0 0 0-4 4l3 3a3 3 0 0 0 4 0m2 3 2 2a3 3 0 0 0 4-4l-3-3a3 3 0 0 0-4 0m-2-2 4 4',
	diamond: 'm12 3 9 9-9 9-9-9 9-9Zm0 5 4 4-4 4-4-4 4-4Z'
};
const categories = [
	['all', 'All equipment'],
	['weapon', 'Weapons'],
	['armor', 'Armor'],
	['garment', 'Garments'],
	['accessory', 'Accessories'],
	['other', 'Other equipment']
];
const normalSlots = {
	head_top: 'Upper headgear', head_mid: 'Middle headgear', head_bottom: 'Lower headgear',
	armor: 'Armor', weapon: 'Weapon', shield: 'Shield', garment: 'Garment', shoes: 'Footgear',
	accessory1: 'Accessory 1', accessory2: 'Accessory 2'
};

function icon(name) {
	return `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="${icons[name]}"/></svg>`;
}

export function getEquipmentCategory(item) {
	if (item.type === ItemType.WEAPON) return 'weapon';
	if (item.type === ItemType.AMMO) return 'other';
	if (item.type !== ItemType.ARMOR && item.type !== ItemType.SHADOWGEAR) return null;

	const location = item.location || item.WearLocation || 0;
	if (location & (EquipLocation.GARMENT | EquipLocation.COSTUME_ROBE | EquipLocation.SHADOW_GARMENT)) return 'garment';
	if (location & (EquipLocation.ACCESSORY1 | EquipLocation.ACCESSORY2 |
		EquipLocation.SHADOW_R_ACCESSORY_SHADOW | EquipLocation.SHADOW_L_ACCESSORY_SHADOW)) return 'accessory';
	if (location & (EquipLocation.COSTUME_HEAD_TOP | EquipLocation.COSTUME_HEAD_MID |
		EquipLocation.COSTUME_HEAD_BOTTOM | EquipLocation.COSTUME_FLOOR)) return 'other';
	return 'armor';
}

function makeEquipmentCell(item, select) {
	const button = document.createElement('button');
	const name = document.createElement('span');
	name.innerHTML = DB.getItemName(item);
	button.type = 'button';
	button.className = 'equipment-inventory-item';
	button.dataset.index = item.index;
	button.setAttribute('aria-label', name.textContent);
	button.title = name.textContent;
	button.draggable = true;
	button.addEventListener('click', () => select(item.index, false));
	button.addEventListener('dragstart', event => {
		globalThis.window._OBJ_DRAG_ = { type: 'item', from: 'Inventory', data: item };
		event.dataTransfer.setData('Text', JSON.stringify(globalThis.window._OBJ_DRAG_));
	});
	button.addEventListener('dragend', () => { delete globalThis.window._OBJ_DRAG_; });
	const data = DB.getItemInfo(item.ITID);
	const resource = item.IsIdentified ? data.identifiedResourceName : data.unidentifiedResourceName;
	if (resource) {
		Client.loadFile(DB.INTERFACE_PATH + 'item/' + resource + '.bmp', url => {
			button.style.backgroundImage = `url("${url}")`;
			button.classList.add('has-sprite');
		});
	}
	const fallback = document.createElement('span');
	fallback.className = 'equipment-inventory-fallback';
	fallback.innerHTML = icon(getEquipmentCategory(item));
	button.append(fallback);
	if (item.count > 1 || item.RefiningLevel > 0 || item.refiningLevel > 0) {
		const quantity = document.createElement('span');
		quantity.className = 'equipment-quantity';
		quantity.textContent = item.count > 1 ? item.count : '+' + (item.RefiningLevel || item.refiningLevel);
		button.append(quantity);
	}
	return button;
}

export function setupEquipmentPanel(component) {
	const root = component.getRoot();
	const window = root.getElementById(component.name);
	const panel = window.querySelector('.panel');
	const legacyFooter = panel.querySelector('.footer');
	panel.querySelector('.status_component')?.remove();
	const tabs = window.querySelector('#tabs');
	const general = panel.querySelector('#general');
	const costume = panel.querySelector('#costume');
	const other = [panel.querySelector('#title'), panel.querySelector('#damageskin')].filter(Boolean);

	window.classList.add('equipment-window');
	window.setAttribute('role', 'dialog');
	window.setAttribute('aria-label', 'Equipment');
	window.setAttribute('aria-modal', 'true');
	window.querySelector('.titlebar').outerHTML = renderCharacterHeader('equipment-heading', 'Character Status', 'Equipment');
	const header = window.querySelector('.status-header');
	header.classList.add('titlebar');
	header.querySelector('h2').innerHTML = '<span class="equipment-desktop-heading">Character Status</span><span class="equipment-touch-heading">Equipment</span>';
	header.insertAdjacentHTML('afterbegin', '<img class="equipment-logo" src="/applications/pwa/assets/ragnarok-forever-logo.png" alt="Ragnarok Forever">');

	const backdrop = document.createElement('div');
	backdrop.className = 'equipment-backdrop';
	window.before(backdrop);
	for (const type of ['touchstart', 'touchmove', 'touchend', 'touchcancel', 'mousedown', 'mouseup', 'click', 'wheel']) {
		backdrop.addEventListener(type, event => event.stopPropagation(), { passive: true });
	}

	const stage = document.createElement('section');
	stage.className = 'equipment-stage';
	stage.setAttribute('aria-labelledby', 'equipped-items-heading');
	stage.innerHTML = `<h3 id="equipped-items-heading">${icon('link')} Equipment</h3>`;
	stage.append(general, costume);

	const options = document.createElement('details');
	options.className = 'equipment-options';
	options.innerHTML = '<summary>Equipment options</summary><div class="equipment-options-body"></div>';
	const optionsBody = options.querySelector('.equipment-options-body');
	tabs.hidden = true;
	optionsBody.append(tabs);
	for (const tab of tabs.querySelectorAll('a')) {
		const button = document.createElement('button');
		button.type = 'button';
		button.textContent = ({general: 'Equipment', costume: 'Costume', title: 'Title', damageskin: 'Damage Font'})[tab.hash.slice(1)];
		button.addEventListener('click', () => { tab.click(); options.open = false; });
		optionsBody.append(button);
	}
	const visibility = legacyFooter.querySelector('.show_equip');
	visibility.nextElementSibling.removeAttribute('data-text');
	visibility.nextElementSibling.textContent = 'Allow others to view equipment';
	visibility.setAttribute('aria-label', 'Allow others to view equipment');
	optionsBody.querySelector('.show_costume')?.setAttribute('aria-label', 'Show costume');
	optionsBody.append(visibility.parentNode);
	stage.insertAdjacentHTML('beforeend', '<div class="equipment-stage-actions"><label title="This client does not support equipment effects in the preview"><input type="checkbox" disabled> Show Equip Effects</label></div>');
	stage.querySelector('.equipment-stage-actions').append(options);

	const bag = document.createElement('details');
	bag.className = 'equipment-bag';
	const compact = matchMedia('(max-width: 767px), (orientation: landscape) and (max-height: 540px)');
	bag.innerHTML = `
		<summary>Available Equipment</summary>
		<div class="equipment-bag-body">
			<div class="equipment-filters" role="group" aria-label="Equipment categories">${categories.map(([key, label]) =>
				`<button type="button" data-filter="${key}" aria-label="${label}" title="${label}" aria-pressed="${key === 'all'}">${key === 'all' ? 'All' : icon(key)}</button>`
			).join('')}</div>
			<div class="equipment-inventory-grid" aria-label="Available equipment"></div>
		</div>`;

	const summary = document.createElement('details');
	summary.className = 'equipment-summary';

	summary.innerHTML = `
		<summary>${icon('diamond')} <span>Equip Info (Total)</span></summary>
		<dl>${battle.map(label => `<div class="equipment-stat-row"><dt>${label}</dt><dd data-stat="${label}">—</dd></div>`).join('')}</dl>`;
	const actions = document.createElement('div');
	actions.className = 'equipment-actions';
	actions.innerHTML = `<button class="equipment-info-toggle" type="button" aria-expanded="false">Equip Info</button>
		<button class="equipment-preset" type="button">${icon('save')} Equipment Preset</button>`;

	const preset = actions.querySelector('.equipment-preset');
	const switchButton = legacyFooter.querySelector('.switch_equip');
	preset.disabled = !switchButton || PACKETVER.value < 20170621;
	preset.title = preset.disabled ? 'Equipment switching is unavailable on this server' : 'Open the server’s equipment switch set';
	preset.addEventListener('click', () => switchButton?.click());
	const infoToggle = actions.querySelector('.equipment-info-toggle');
	infoToggle.addEventListener('click', () => {
		summary.open = !summary.open;
		if (summary.open) summary.scrollIntoView({ block: 'nearest' });
	});
	summary.querySelector('summary').addEventListener('click', event => {
		if (!compact.matches) event.preventDefault();
	});
	summary.addEventListener('toggle', () => infoToggle.setAttribute('aria-expanded', summary.open));

	panel.prepend(stage, bag, ...other, summary);
	panel.insertAdjacentHTML('afterbegin', renderCharacterProfile());
	function placeActions() {
		bag.open = !compact.matches;
		summary.open = !compact.matches;
		if (compact.matches) panel.after(actions);
		else bag.append(actions);
	}
	compact.addEventListener('change', placeActions);
	placeActions();
	for (const gear of [general, costume]) {
		const canvas = gear.querySelector('canvas');
		canvas.width = 96;
		canvas.height = 144;
		canvas.setAttribute('aria-label', 'Character preview');
		for (const cell of gear.querySelectorAll('td.col1, td.col3')) {
			const slot = cell.classList[0];
			const label = normalSlots[slot] || slot.replaceAll('_', ' ');
			cell.dataset.slotLabel = label;
			cell.title = label;
		}
	}
	panel.addEventListener('click', event => {
		const item = event.target.closest('.equipment-stage .item');
		if (item) select(Number(item.dataset.index), true);
	});

	const grid = bag.querySelector('.equipment-inventory-grid');
	let filter = 'all';
	let displayed = [];
	bag.querySelector('.equipment-filters').addEventListener('click', event => {
		const button = event.target.closest('[data-filter]');
		if (!button) return;
		filter = button.dataset.filter;
		for (const tab of bag.querySelectorAll('[data-filter]')) tab.setAttribute('aria-pressed', tab === button);
		updateInventory();
		grid.scrollTop = 0;
	});

	let currentInfoAction;
	let selectedElement;

	function markSelection() {
		let next;
		if (currentInfoAction && ItemInfo.getEquipmentAction() === currentInfoAction) {
			const section = currentInfoAction.equipped ? stage : grid;
			next = section.querySelector(`[data-index="${currentInfoAction.index}"]`);
		}
		if (next === selectedElement) return;
		selectedElement?.classList.remove('selected-equipment');
		selectedElement = next;
		selectedElement?.classList.add('selected-equipment');
	}

	function select(index, equipped) {
		const item = equipped ? component.getEquippedItem(index) : Inventory.getItemByIndex(index);
		if (!item) return;
		ItemInfo.setStackLayer?.(RPG_WINDOW_LAYER + 2);
		ItemInfo.append();
		ItemInfo.uid = item.ITID;
		ItemInfo.setItem(item);
		currentInfoAction = {
			index, equipped,
			label: equipped ? 'Unequip' : 'Equip',
			disabled: component.hasPendingEquipmentChange() || (!equipped && (!item.IsIdentified || Boolean(item.IsDamaged))),
			request: () => component.requestEquipmentChange(index, equipped)
		};
		ItemInfo.setEquipmentAction(currentInfoAction);
		markSelection();
		ItemInfo.focus();
	}

	function updateInventory() {
		const items = (Inventory.list ?? []).filter(item => {
			const category = getEquipmentCategory(item);
			return category && (filter === 'all' || filter === category);
		});
		const snapshot = items.map(item => [
			item.index, item.ITID, item.count, item.IsIdentified, item.IsDamaged,
			item.RefiningLevel, item.refiningLevel, item.enchantgrade
		].join(':'));
		if (grid.childElementCount && displayed.length === snapshot.length && displayed.every((key, i) => key === snapshot[i])) return;
		displayed = snapshot;
		const fragment = document.createDocumentFragment();
		for (const item of items) fragment.append(makeEquipmentCell(item, select));
		for (let i = items.length; i < 25; i++) {
			const placeholder = document.createElement('span');
			placeholder.className = 'equipment-inventory-empty';
			placeholder.setAttribute('aria-hidden', 'true');
			fragment.append(placeholder);
		}
		grid.replaceChildren(fragment);
	}

	function setTab(tab) {
		panel.dataset.activeTab = tab;
		const generalView = tab === 'general';
		bag.hidden = !generalView;
		summary.hidden = !generalView;
		actions.hidden = !generalView;
	}
	function update() {
		updateCharacterProfile(panel);
		for (const [label, value] of WinStats.getEquipmentStats?.()?.battle ?? []) {
			summary.querySelector(`[data-stat="${label}"]`).textContent = value;
		}
		if (bag.open && !bag.hidden) updateInventory();
		markSelection();
	}
	bag.addEventListener('toggle', () => { if (bag.open) updateInventory(); });
	setTab('general');
	function updateRequest(index, equipped, accepted, message) {
		if (!currentInfoAction || ItemInfo.getEquipmentAction() !== currentInfoAction) return;
		if (accepted) {
			if (currentInfoAction.index === index && currentInfoAction.equipped === equipped) ItemInfo.remove();
			else select(currentInfoAction.index, currentInfoAction.equipped);
			return;
		}
		const item = currentInfoAction.equipped ? component.getEquippedItem(currentInfoAction.index) : Inventory.getItemByIndex(currentInfoAction.index);
		currentInfoAction.disabled = !item || (!currentInfoAction.equipped && (!item.IsIdentified || Boolean(item.IsDamaged)));
		ItemInfo.setEquipmentAction(currentInfoAction, currentInfoAction.index === index ? message : '');
	}

	function closeItemInfo() {
		if (currentInfoAction && ItemInfo.getEquipmentAction() === currentInfoAction) ItemInfo.remove();
	}

	return { setTab, update, select, updateRequest, closeItemInfo };
}
