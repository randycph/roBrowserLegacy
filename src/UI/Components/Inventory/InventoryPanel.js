import DB from 'DB/DBManager.js';
import ItemType from 'DB/Items/ItemType.js';
import ShortCut from 'UI/Components/ShortCut/ShortCut.js';
import UIManager from 'UI/UIManager.js';

const categories = [
	['all', 'All', 'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z'],
	['equipment', 'Equipment', 'M4 4l2 6 10 10 4-4L10 6z M20 4l-2 6-4 4 M9 15l-5 5 M17 13l4 4 M7 13l-4 4'],
	['consumable', 'Consumable', 'M9 3h6 M10 3v7l-4 4a4 4 0 004 7h4a4 4 0 004-7l-4-4V3 M8 14h8'],
	['material', 'Material', 'M12 3l6 4-2 7-7 1-4-5z M4 12l4 5-2 4-4-2 M17 14l5 2-1 4-6 1'],
	['card', 'Card', 'M5 3h14v18H5z M12 7l4 5-4 5-4-5z'],
	['pet', 'Pet', 'M12 4c2 4 8 5 8 10a8 6 0 01-16 0c0-5 6-6 8-10z M9 13h.1 M15 13h.1 M10 16q2 2 4 0'],
	['quest', 'Quest', 'M7 4h13v3H8a2 2 0 00-2 2v9 M7 18h12v2H6a3 3 0 010-6 M10 10h7 M10 13h7'],
	['misc', 'Misc', 'M5 12h.1 M12 12h.1 M19 12h.1'],
	['favorite', 'Favorites', 'M12 3l2.7 5.6 6.2.9-4.5 4.4 1 6.1-5.4-2.9-5.4 2.9 1-6.1-4.5-4.4 6.2-.9z']
];
const sidebarOrder = ['all', 'consumable', 'equipment', 'card', 'pet', 'material', 'quest', 'misc', 'favorite'];

function itemDescription(item, info) {
	const description = item.IsIdentified ? info.identifiedDescriptionName : info.unidentifiedDescriptionName;
	const lines = Array.isArray(description) ? description.join('\n') : String(description ?? '');
	return lines.replace(/\^[a-f0-9]{6}/gi, '')
		.split(/\r?\n/)
		.filter(line => !/^\s*[_=-]{3,}\s*$/.test(line))
		.join('\n')
		.trim();
}

function itemCategory(item, info, description) {
	switch (item.type) {
		case ItemType.WEAPON:
		case ItemType.ARMOR:
		case ItemType.SHADOWGEAR:
			return 'equipment';
		case ItemType.HEALING:
		case ItemType.USABLE:
		case ItemType.DELAYCONSUME:
		case ItemType.CASH:
			return 'consumable';
		case ItemType.CARD:
			return 'card';
		case ItemType.PETEGG:
		case ItemType.PETARMOR:
			return 'pet';
		case ItemType.ETC:
			return info.questItem === true || /^\s*\[?quest item\]?\s*$/im.test(description) ? 'quest' : 'material';
		default:
			return 'misc';
	}
}

function canUse(item) {
	if (item.type === ItemType.DELAYCONSUME || item.type === ItemType.PETEGG) {
		return false;
	}
	const category = itemCategory(item, {}, '');
	if (category === 'equipment' || item.type === ItemType.PETARMOR || item.type === ItemType.AMMO) {
		return Boolean(item.IsIdentified && !item.IsDamaged);
	}
	return category === 'consumable' || category === 'card';
}

export function setupInventoryPanel(component, { favoriteTab, setFavorite }) {
	const root = component.getRoot();
	const find = selector => root.querySelector(selector);
	const content = find('.content');
	const scroll = find('.scroll-host');
	const shortcuts = find('.shortcut-choices');
	const saleQuantity = find('.sell-quantity');
	const saleAmount = find('.sell-amount');
	const saleMax = find('#inventory-sell-max');
	const sellButton = find('.sell-selection');
	const saleMinus = find('.sell-minus');
	const salePlus = find('.sell-plus');
	let category = 'all';
	let selection = null;
	let scheduled = false;
	let saleItemKey = null;

	function message(text = '') {
		const node = find('.inventory-message');
		node.hidden = !text;
		node.textContent = text;
	}

	function syncSaleButtons() {
		const count = saleAmount.valueAsNumber;
		sellButton.disabled = !saleAmount.validity.valid || !Number.isSafeInteger(count);
		saleMinus.disabled = count <= 1;
		salePlus.disabled = count >= Number(saleAmount.max);
	}

	function renderSelection(entry) {
		const selectionInfo = find('.selection-info');
		selectionInfo.hidden = !entry;
		if (!entry) {
			shortcuts.hidden = true;
			saleItemKey = null;
			return;
		}

		find('.detail-icon').style.backgroundImage = entry.node.querySelector('.icon').style.backgroundImage;
		find('.detail-name').textContent = entry.name;
		find('.detail-category').textContent = categories.find(([key]) => key === entry.category)?.[1] ?? 'Misc';
		find('.detail-quantity').textContent = `Qty: ${entry.item.count || 1}`;
		const description = find('.detail-description');
		if (description.textContent !== entry.description) {
			description.textContent = entry.description;
			description.scrollTop = 0;
		}
		description.hidden = !entry.description;
		const use = find('.use-selection');
		use.disabled = !canUse(entry.item);
		use.textContent = entry.category === 'equipment' || entry.item.type === ItemType.AMMO ? 'Equip' : 'Use';
		const restriction = DB.getItemInfo(entry.item.ITID).moveInfo;
		const restricted = restriction?.NPCSale === true ||
			Boolean(component.npcsalelock && entry.item.PlaceETCTab);
		const max = entry.item.count ?? 1;
		const itemKey = `${entry.item.index}:${entry.item.ITID}`;
		sellButton.hidden = saleQuantity.hidden = restricted || max < 1;
		if (saleQuantity.hidden) {
			saleItemKey = null;
			return;
		}

		saleAmount.max = String(max);
		saleMax.textContent = `Max ${max}`;
		if (saleItemKey !== itemKey) {
			saleAmount.value = String(max);
		} else if (saleAmount.valueAsNumber > max) {
			saleAmount.value = String(max);
		}
		saleItemKey = itemKey;
		syncSaleButtons();
	}

	function closeItemInfo() {
		find('.item-info-backdrop').hidden = true;
	}

	function openItemInfo(entry) {
		if (!entry) {
			return;
		}

		const info = DB.getItemInfo(entry.item.ITID);
		const icon = entry.node.querySelector('.icon');
		const backdrop = find('.item-info-backdrop');
		find('.item-info-art').style.backgroundImage = icon.style.backgroundImage;
		find('.item-info-name').textContent = entry.name;
		find('.item-info-category').textContent = categories.find(([key]) => key === entry.category)?.[1] ?? 'Misc';
		find('.item-info-quantity').textContent = `Qty: ${entry.item.count || 1}`;
		find('.item-info-description').textContent = entry.description;

		const properties = find('.item-info-properties');
		properties.replaceChildren();
		const propertyValues = [['Type', categories.find(([key]) => key === entry.category)?.[1] ?? 'Misc']];
		const weight = info.Weight ?? info.weight;
		if (Number.isFinite(Number(weight))) {
			propertyValues.push(['Weight', String(Number(weight))]);
		}
		for (const [label, value] of propertyValues) {
			const row = document.createElement('div');
			row.className = 'item-info-property';
			const heading = document.createElement('strong');
			heading.textContent = `${label}:`;
			const propertyValue = document.createElement('span');
			propertyValue.textContent = value;
			row.append(heading, propertyValue);
			properties.append(row);
		}

		const restrictions = find('.item-transfer-info');
		const transferValues = find('.item-transfer-values');
		transferValues.replaceChildren();
		const moveInfo = info.moveInfo;
		if (moveInfo && Object.keys(moveInfo).length) {
			const labels = {
				Drop: 'Drop',
				Exchange: 'Trade',
				Storage: 'Storage',
				Cart: 'Cart',
				NPCSale: 'NPC Sale',
				Mail: 'Mail',
				Auction: 'Auction',
				GuildStorage: 'Guild Storage'
			};
			for (const [key, label] of Object.entries(labels)) {
				if (typeof moveInfo[key] !== 'boolean') {
					continue;
				}
				const value = document.createElement('span');
				value.className = moveInfo[key] ? 'allowed' : 'restricted';
				value.textContent = `${label}: ${moveInfo[key] ? 'Allowed' : 'Restricted'}`;
				transferValues.append(value);
			}
		}
		restrictions.hidden = transferValues.childElementCount === 0;
		find('.item-info-use').disabled = !canUse(entry.item);
		find('.item-info-use').textContent = entry.category === 'equipment' || entry.item.type === ItemType.AMMO ? 'Equip' : 'Use';
		backdrop.hidden = false;
		find('.close-item-info').focus();
	}

	function refresh() {
		const current = new Map(component.list.map(item => [item.index, item]));
		const entries = [...content.querySelectorAll('.item')].flatMap(node => {
			const item = current.get(Number(node.dataset.index));
			if (!item) {
				return [];
			}
			const info = DB.getItemInfo(item.ITID);
			const name = DB.getItemName(item, { showItemOptions: false }).replace(/<\/?font\b[^>]*>/gi, '');
			const description = itemDescription(item, info);
			return [{ node, item, name, description, category: itemCategory(item, info, description) }];
		});
		let visible = 0;
		let selected = null;
		let first = null;
		for (const [index, entry] of entries.entries()) {
			const id = entry.item.index;
			const inCategory = category === 'all' || category === entry.category ||
				(category === 'favorite' && Boolean(entry.item.PlaceETCTab));
			entry.node.hidden = !inCategory;
			if (entry.node !== content.children[index]) {
				content.insertBefore(entry.node, content.children[index] ?? null);
			}
			entry.node.setAttribute('aria-label', entry.name);
			if (!entry.node.hidden) {
				visible++;
				first ||= entry;
				if (id === selection) {
					selected = entry;
				}
			}
		}

		const focus = selected || first;
		if (selection !== (focus?.item.index ?? null)) {
			shortcuts.hidden = true;
		}
		selection = focus?.item.index ?? null;
		for (const entry of entries) {
			entry.node.setAttribute('aria-selected', String(entry.item.index === selection));
		}
		const columns = Number(getComputedStyle(content).getPropertyValue('--inventory-columns').trim()) || 7;
		const emptySlots = Math.max(0, columns * 4 - visible);
		const filler = [...content.querySelectorAll('.empty-slot')];
		for (const slot of filler.slice(emptySlots)) {
			slot.remove();
		}
		for (let index = filler.length; index < emptySlots; index++) {
			const slot = document.createElement('span');
			slot.className = 'empty-slot';
			slot.setAttribute('aria-hidden', 'true');
			content.append(slot);
		}

		renderSelection(focus);
	}

	function scheduleRefresh() {
		if (!scheduled) {
			scheduled = true;
			queueMicrotask(() => {
				scheduled = false;
				refresh();
			});
		}
	}

	function filter(key) {
		category = key;
		selection = null;
		shortcuts.hidden = true;
		scroll.scrollTop = 0;
		for (const btn of root.querySelectorAll('[data-category]')) {
			btn.classList.toggle('selected', btn.dataset.category === key);
			btn.setAttribute('aria-pressed', String(btn.dataset.category === key));
		}
		refresh();
	}

	function createFilters(container, order) {
		for (const key of order) {
			const [, label, path] = categories.find(([id]) => id === key);
			const btn = document.createElement('button');
			btn.type = 'button';
			btn.className = 'pill';
			btn.dataset.category = key;
			btn.innerHTML = `<svg class="category-glyph" viewBox="0 0 24 24" aria-hidden="true"><path d="${path}" /></svg>`;
			btn.append(key === 'consumable' ? 'Use' : label);
			btn.addEventListener('click', () => filter(key));
			if (favoriteTab && (key === 'favorite' || key === 'all')) {
				btn.addEventListener('dragover', event => event.preventDefault());
				btn.addEventListener('drop', event => setFavorite(event, key === 'favorite'));
			}
			container.append(btn);
		}
	}

	function selectedItem() {
		return selection === null ? null : component.getItemByIndex(selection);
	}

	function choose(node) {
		const item = component.getItemByIndex(Number(node.dataset.index));
		if (!item) {
			return;
		}
		shortcuts.hidden = true;
		selection = item.index;
		message();
		refresh();
	}

	find('.use-selection').addEventListener('click', () => {
		const item = selectedItem();
		if (item && canUse(item)) {
			component.useItem(item);
		}
	});
	function stepSaleQuantity(delta) {
		const count = saleAmount.valueAsNumber;
		const next = Number.isSafeInteger(count) ? count + delta : 1;
		saleAmount.value = String(Math.max(1, Math.min(Number(saleAmount.max), next)));
		syncSaleButtons();
	}

	saleAmount.addEventListener('input', syncSaleButtons);
	saleMinus.addEventListener('click', () => stepSaleQuantity(-1));
	salePlus.addEventListener('click', () => stepSaleQuantity(1));
	sellButton.addEventListener('click', () => {
		const item = selectedItem();
		const count = saleAmount.valueAsNumber;
		const store = UIManager.getComponent('NpcStore');
		if (item && store?.sellInventoryItem?.(item, count, result => {
			message(result ? `Sold ×${result.count.toLocaleString()} · +${result.zeny.toLocaleString()} Zeny` : 'The sale failed.');
		})) {
			message('Selling…');
		} else if (item && store?.queueInventorySale?.(item, count)) {
			message('Added to the shop sale.');
		} else {
			message('Unable to sell this item right now.');
		}
	});
	find('.inspect-selection').addEventListener('click', event => {
		event.preventDefault();
		event.stopPropagation();
		const item = selectedItem();
		const node = content.querySelector(`.item[data-index="${selection}"]`);
		const info = item && DB.getItemInfo(item.ITID);
		if (item && node && info) {
			const name = DB.getItemName(item, { showItemOptions: false }).replace(/<\/?font\b[^>]*>/gi, '');
			const description = itemDescription(item, info);
			openItemInfo({ item, node, name, description, category: itemCategory(item, info, description) });
		}
	});
	find('.close-item-info').addEventListener('click', closeItemInfo);
	find('.item-info-close').addEventListener('click', closeItemInfo);
	find('.item-info-backdrop').addEventListener('click', event => {
		if (event.target === event.currentTarget) {
			closeItemInfo();
		}
	});
	find('.item-info-use').addEventListener('click', () => {
		const item = selectedItem();
		if (item && canUse(item)) {
			closeItemInfo();
			component.useItem(item);
		}
	});
	find('.shortcut-selection').addEventListener('click', () => {
		if (!shortcuts.hidden) {
			shortcuts.hidden = true;
			return;
		}
		shortcuts.replaceChildren();
		const list = ShortCut.getList();
		for (let index = 0; index < 9; index++) {
			const slot = document.createElement('button');
			slot.type = 'button';
			slot.className = 'pill';
			slot.textContent = `F${index + 1}`;
			const assigned = list[index];
			if (assigned?.ID) {
				slot.title = 'Replace assigned shortcut';
				slot.setAttribute('aria-label', `Replace shortcut F${index + 1}`);
			}
			slot.addEventListener('click', () => {
				const item = selectedItem();
				if (item && ShortCut.assignInventoryItem(index, item)) {
					message(`Assigned to F${index + 1}.`);
					shortcuts.hidden = true;
				}
			});
			shortcuts.append(slot);
		}
		shortcuts.hidden = false;
	});
	scroll.addEventListener('wheel', event => event.stopPropagation());
	find('.inventory-sidebar').addEventListener('wheel', event => event.stopPropagation());
	find('.inventory-detail').addEventListener('wheel', event => event.stopPropagation());
	const available = keys => keys.filter(key => favoriteTab || key !== 'favorite');
	createFilters(find('.inventory-sidebar'), available(sidebarOrder));
	filter('all');

	const observer = new MutationObserver(scheduleRefresh);
	observer.observe(content, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['style'] });

	return {
		choose,
		refresh: scheduleRefresh,
		reset() {
			filter('all');
			message();
		}
	};
}
