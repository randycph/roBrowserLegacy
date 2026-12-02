import DB from 'DB/DBManager.js';
import ItemType from 'DB/Items/ItemType.js';
import Client from 'Core/Client.js';
import Session from 'Engine/SessionStorage.js';
import Inventory from 'UI/Components/Inventory/Inventory.js';

const categoryIcons = {
	All: 'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',
	Consumable: 'M9 3h6 M10 3v7l-4 4a4 4 0 0 0 4 7h4a4 4 0 0 0 4-7l-4-4V3 M8 14h8',
	Equipment: 'M4 4l2 6 10 10 4-4L10 6z M20 4l-2 6-4 4 M9 15l-5 5 M17 13l4 4 M7 13l-4 4',
	Material: 'M12 3l6 4-2 7-7 1-4-5z M4 12l4 5-2 4-4-2 M17 14l5 2-1 6-4 1',
	Card: 'M5 3h14v18H5z M12 7l4 5-4 5-4-5z',
	Misc: 'M5 12h.1 M12 12h.1 M19 12h.1'
};

const maxQuantity = 30000;

function categoryFor(type) {
	switch (type) {
		case ItemType.HEALING:
		case ItemType.USABLE:
		case ItemType.DELAYCONSUME:
		case ItemType.CASH:
			return 'Consumable';
		case ItemType.WEAPON:
		case ItemType.ARMOR:
		case ItemType.SHADOWGEAR:
			return 'Equipment';
		case ItemType.ETC:
			return 'Material';
		case ItemType.CARD:
			return 'Card';
		default:
			return 'Misc';
	}
}

function formatZeny(value) {
	return `Z ${value.toLocaleString()}`;
}

export function setupFieldStore(component, getSellableItem) {
	const view = component.getRoot().querySelector('.shop-window');
	const find = selector => view.querySelector(selector);
	const catalog = find('.shop-items');
	const empty = find('.shop-empty');
	const search = find('.shop-search');
	const quantity = find('.shop-amount');
	const minus = find('.shop-minus');
	const plus = find('.shop-plus');
	const confirm = find('.shop-confirm');
	const switchMode = find('.shop-switch');
	const message = find('.shop-message');
	const description = find('.shop-description');
	const rows = new Map();
	const tabs = new Map();
	let selected = null;
	let category = 'All';
	let submitting = false;
	let loading = true;
	let selling = false;

	function readQuantity() {
		return Math.min(Number(quantity.max), Math.max(1, Math.trunc(quantity.valueAsNumber) || 1));
	}

	function balance() {
		return Number(Session.zeny ?? Session.Entity?.money ?? 0);
	}

	function updateTotal() {
		const amount = readQuantity();
		const total = selected ? amount * selected.price : 0;
		const enabled = Boolean(selected) && !submitting;
		find('.shop-total strong').textContent = selected ? formatZeny(total) : '—';
		find('.shop-zeny strong').textContent = balance().toLocaleString();
		quantity.disabled = !enabled;
		minus.disabled = !enabled || amount <= 1;
		plus.disabled = !enabled || amount >= Number(quantity.max);
		confirm.disabled = !enabled;
		switchMode.disabled = loading || submitting;
	}

	function select(entry) {
		if (selected) {
			rows.get(selected)?.setAttribute('aria-pressed', 'false');
		}
		selected = entry;
		quantity.max = selling && entry ? Math.min(maxQuantity, entry.item.count ?? 1) : maxQuantity;
		quantity.value = '1';
		message.hidden = true;
		find('.shop-summary').hidden = !entry;
		description.hidden = !entry;
		if (entry) {
			rows.get(entry).setAttribute('aria-pressed', 'true');
			find('.shop-name').textContent = entry.name;
			find('.shop-category').textContent = entry.category;
			find('.shop-price').textContent = formatZeny(entry.price);
			const owned = selling
				? entry.item.count ?? 1
				: (Inventory.list ?? []).reduce((sum, item) => sum + (item.ITID === entry.item.ITID ? item.count ?? 1 : 0), 0);
			find('.shop-owned').textContent = owned.toLocaleString();
			const lines = entry.item.IsIdentified ? entry.info.identifiedDescriptionName : entry.info.unidentifiedDescriptionName;
			description.textContent = (Array.isArray(lines) ? lines.join('\n') : String(lines ?? ''))
				.replace(/\^[a-f0-9]{6}/gi, '')
				.replace(/^\s*[_=-]{3,}\s*$/gm, '')
				.trim();
			description.scrollTop = 0;
			const icon = find('.shop-detail-icon');
			icon.style.backgroundImage = entry.icon?.style.backgroundImage ?? '';
		}
		updateTotal();
	}

	function filterItems() {
		const query = search.value.trim().toLocaleLowerCase();
		let firstMatch = null;
		for (const [entry, row] of rows) {
			row.hidden = (category !== 'All' && entry.category !== category) || !entry.searchName.includes(query);
			if (!row.hidden) {
				firstMatch ??= entry;
			}
		}
		catalog.hidden = !firstMatch;
		empty.hidden = Boolean(firstMatch);
		empty.textContent = rows.size ? 'No items match your search.'
			: selling ? 'No items available to sell.' : 'No items available.';
		catalog.scrollTop = 0;
		if (!selected || rows.get(selected).hidden) {
			select(firstMatch);
		}
	}

	function activateCategory(label) {
		category = label;
		for (const [name, tab] of tabs) {
			tab.setAttribute('aria-pressed', String(name === label));
		}
		filterItems();
	}

	for (const [label, path] of Object.entries(categoryIcons)) {
		const button = document.createElement('button');
		button.type = 'button';
		button.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${path}"/></svg>`;
		button.append(document.createTextNode(label));
		button.setAttribute('aria-pressed', String(label === category));
		button.addEventListener('click', () => activateCategory(label));
		find('.shop-categories').append(button);
		tabs.set(label, button);
	}

	search.addEventListener('input', filterItems);
	quantity.addEventListener('input', () => {
		message.hidden = true;
		updateTotal();
	});
	quantity.addEventListener('change', () => {
		quantity.value = readQuantity();
	});
	for (const [button, step] of [[minus, -1], [plus, 1]]) {
		button.addEventListener('click', () => {
			quantity.value = readQuantity() + step;
			message.hidden = true;
			updateTotal();
		});
	}
	for (const button of view.querySelectorAll('.shop-close, .shop-cancel')) {
		button.addEventListener('click', () => component.remove());
	}
	switchMode.addEventListener('click', () => {
		component.requestFieldStoreType(selling ? component.Type.BUY : component.Type.SELL);
	});
	confirm.addEventListener('click', () => {
		if (!selected || submitting) {
			return;
		}
		const count = readQuantity();
		let error;
		if (selling) {
			const current = getSellableItem(selected.item.index);
			if (!current || current.ITID !== selected.item.ITID || count > (current.count ?? 1)) {
				error = 'That quantity is no longer available to sell.';
			}
		} else if (count * selected.price > balance()) {
			error = 'Not enough Zeny.';
		}
		if (error) {
			message.textContent = error;
			message.hidden = false;
			return;
		}
		submitting = true;
		message.hidden = true;
		updateTotal();
		component.onSubmit([{ ...selected.item, count }]);
	});

	return {
		setItems(items, type) {
			selling = type === component.Type.SELL;
			switchMode.textContent = selling ? 'Buy items' : 'Sell items';
			confirm.querySelector('span').textContent = selling ? 'Sell' : 'Buy';
			find('.shop-price-label').textContent = selling ? 'Sell price:' : 'Price:';
			find('.shop-total span').textContent = selling ? 'You receive' : 'Total Price';
			catalog.setAttribute('aria-label', selling ? 'Items available to sell' : 'Items available to buy');
			rows.clear();
			catalog.replaceChildren();
			submitting = false;
			loading = !items;
			select(null);
			search.value = '';
			for (const listing of items ?? []) {
				const item = selling ? listing : { ...listing, IsIdentified: true };
				const info = DB.getItemInfo(item.ITID);
				const name = DB.getItemName(item).replace(/<[^>]*>/g, '');
				const entry = {
					item,
					info,
					name,
					searchName: name.toLocaleLowerCase(),
					price: Number(selling ? item.price : item.discountprice ?? item.price),
					category: categoryFor(item.type ?? info.type)
				};
				const row = document.createElement('button');
				row.type = 'button';
				row.className = 'shop-item';
				row.setAttribute('aria-pressed', 'false');
				row.innerHTML = '<span class="shop-item-icon"></span><span class="shop-item-text"><strong></strong><span class="shop-item-price"><span class="shop-coin" aria-label="Zeny">Z</span></span></span>';
				row.querySelector('strong').textContent = name;
				row.querySelector('.shop-item-price').append(document.createTextNode(entry.price.toLocaleString()));
				row.addEventListener('click', () => {
					if (!submitting && selected !== entry) {
						select(entry);
					}
				});
				entry.icon = row.querySelector('.shop-item-icon');
				catalog.append(row);
				rows.set(entry, row);
				const resource = item.IsIdentified ? info.identifiedResourceName : info.unidentifiedResourceName;
				Client.loadFile(`${DB.INTERFACE_PATH}item/${resource}.bmp`, data => {
					if (!data || !rows.has(entry)) {
						return;
					}
					entry.icon.style.backgroundImage = `url("${data}")`;
					if (selected === entry) {
						find('.shop-detail-icon').style.backgroundImage = entry.icon.style.backgroundImage;
					}
				});
			}
			activateCategory('All');
			if (!items) {
				empty.textContent = 'Loading items…';
			}
		}
	};
}
