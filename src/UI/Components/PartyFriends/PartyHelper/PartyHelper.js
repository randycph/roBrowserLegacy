/**
 * The Party and Friends action dialogs.
 */
import UIManager from 'UI/UIManager.js';
import GUIComponent from 'UI/GUIComponent.js';
import 'UI/Elements/Elements.js';
import KEYS from 'Controls/KeyEventHandler.js';
import PACKETVER from 'Network/PacketVerManager.js';
import WhisperBox from 'UI/Components/WhisperBox/WhisperBox.js';
import ContextMenu from 'UI/Components/ContextMenu/ContextMenu.js';
import { centerPanel, RPG_WINDOW_LAYER } from '../../RpgPanel.js';
import htmlText from './PartyHelper.html?raw';
import cssText from './PartyHelper.css?raw';

const PartyHelper = new GUIComponent('PartyHelper', cssText);
PartyHelper.setStackLayer(RPG_WINDOW_LAYER + 100);
PartyHelper.render = () => htmlText;
PartyHelper.captureKeyEvents = true;

PartyHelper.Type = {
	CREATE: 0,
	SETUP: 1,
	INVITE: 2,
	FRIEND_SETUP: 3,
	CONFIRMATION: 4
};

const modes = ['create', 'setup', 'invite', 'friend', 'confirmation'];
const partySettings = ['exp_share', 'item_share', 'item_sharing_type'];
const friendSettings = ['open1to1Stranger', 'open1to1Friend', 'alarm1to1'];
let currentType = PartyHelper.Type.CREATE;
let onConfirm;

PartyHelper.init = function init() {
	const root = this.getRoot();
	const backdrop = root.querySelector('.party-helper-backdrop');
	for (const type of [
		'touchstart',
		'touchmove',
		'touchend',
		'touchcancel',
		'mousedown',
		'mouseup',
		'click',
		'wheel'
	]) {
		backdrop.addEventListener(type, event => event.stopPropagation(), {
			passive: true
		});
	}

	root.querySelector('.close').addEventListener('click', () => this.remove());
	root.querySelector('.cancel').addEventListener('click', () => this.remove());
	root.querySelector('form').addEventListener('submit', event => {
		event.preventDefault();
		onValidate();
	});
	root.querySelector('.friend-settings').addEventListener('change', event => {
		const input = event.target;
		const preferences = WhisperBox.preferences;
		preferences[input.name] = input.checked;
		preferences.save();
	});

	this.draggable('.titlebar');
};

PartyHelper.onKeyDown = function onKeyDown(event) {
	if (event.which === KEYS.ESCAPE || event.key === 'Escape') {
		this.remove();
		event.stopImmediatePropagation();
		return false;
	}

	// Keep shortcuts away from the open form while allowing native control behavior.
	if (this.getRoot().activeElement) {
		event.stopPropagation();
	}
	return true;
};

PartyHelper.onAppend = function onAppend() {
	this.getRoot().querySelector('.name').value = '';
};

PartyHelper.onRemove = function onRemove() {
	onConfirm = undefined;
};

PartyHelper.setType = function setType(type) {
	if (type === PartyHelper.Type.FRIEND_SETUP && PACKETVER.value < 20090617) {
		type = PartyHelper.Type.SETUP;
	}

	currentType = type;
	const root = this.getRoot();
	const mode = modes[type];
	for (const element of root.querySelectorAll('[data-mode]')) {
		element.hidden = !element.dataset.mode.split(' ').includes(mode);
	}

	for (const fieldset of root.querySelectorAll('fieldset')) {
		fieldset.disabled = false;
	}
	root.querySelector('.ok').disabled = false;
	root.querySelector('.ok').textContent = {
		create: 'Create',
		invite: 'Invite',
		setup: 'Apply',
		friend: 'Done',
		confirmation: 'OK'
	}[mode];
	root.querySelector('.cancel').hidden = mode === 'friend';
	root.querySelector('.party-helper-content').scrollTop = 0;
	centerPanel(this._host);
};

PartyHelper.getType = function getType() {
	return currentType;
};

PartyHelper.setOptions = function setOptions(options, editable) {
	const root = this.getRoot();
	for (const name of partySettings) {
		const inputs = root.querySelectorAll(`input[name="${name}"]`);
		for (const input of inputs) {
			if (options[name] !== undefined) {
				input.checked = Number(options[name]) === Number(input.value);
			}
		}
		inputs[0].closest('fieldset').disabled = !editable;
	}
	root.querySelector('.ok').disabled = !editable;
};

PartyHelper.setFriendOptions = function setFriendOptions(options) {
	const root = this.getRoot();
	for (const name of friendSettings) {
		root.querySelector(`input[name="${name}"]`).checked = options[name] === true || Number(options[name]) === 1;
	}
};

PartyHelper.showConfirmation = function showConfirmation(title, message, confirm) {
	this.append();
	const root = this.getRoot();
	root.querySelector('.confirmation-title').textContent = title;
	root.querySelector('.confirmation-message').textContent = message;
	onConfirm = confirm;
	this.setType(PartyHelper.Type.CONFIRMATION);
	root.querySelector('.cancel').hidden = !confirm;
};

PartyHelper.openContextMenu = function openContextMenu() {
	ContextMenu.remove();
	ContextMenu.append();
	raiseAboveParty(ContextMenu);

	const host = ContextMenu._host;
	host.dataset.partyMenu = '';
	host.addEventListener('x_remove', () => delete host.dataset.partyMenu, { once: true });
	requestAnimationFrame(() => {
		if (!host.isConnected || !host.hasAttribute('data-party-menu')) {
			return;
		}
		const menu = ContextMenu.getRoot().querySelector('.menu');
		const bounds = menu.getBoundingClientRect();
		menu.style.left = `${Math.max(4, Math.min(bounds.left, window.innerWidth - bounds.width - 4))}px`;
		menu.style.top = `${Math.max(4, Math.min(bounds.top, window.innerHeight - bounds.height - 4))}px`;
	});
};

PartyHelper.openWhisper = function openWhisper(name) {
	const conversation = WhisperBox.show(name);
	conversation._host.dataset.partyWhisper = '';
	raiseAboveParty(conversation);
};

function raiseAboveParty(child) {
	const layer = child.stackLayer;
	if (layer > RPG_WINDOW_LAYER) {
		return;
	}
	child.setStackLayer(RPG_WINDOW_LAYER + 100);
	child._host.addEventListener('x_remove', () => child.setStackLayer(layer), { once: true });
}

function onValidate() {
	const root = PartyHelper.getRoot();
	if (root.querySelector('.ok').disabled) return;
	const party = UIManager.getComponent('PartyFriends');
	const name = root.querySelector('.name').value;
	const values = Object.fromEntries(
		partySettings.map(key => [key, Number(root.querySelector(`input[name="${key}"]:checked`)?.value ?? 0)])
	);

	switch (currentType) {
		case PartyHelper.Type.CREATE:
			if (name.length) {
				party.onRequestPartyCreation(name, values.item_share, values.item_sharing_type);
				PartyHelper.remove();
			}
			break;
		case PartyHelper.Type.INVITE:
			if (name.length) {
				party.onRequestAddingMember(0, name);
			}
			break;
		case PartyHelper.Type.SETUP:
			party.onRequestSettingUpdate(values.exp_share, values.item_share, values.item_sharing_type);
			PartyHelper.remove();
			break;
		case PartyHelper.Type.FRIEND_SETUP:
			PartyHelper.remove();
			break;
		case PartyHelper.Type.CONFIRMATION: {
			const confirm = onConfirm;
			PartyHelper.remove();
			confirm?.();
			break;
		}
	}
}

export default UIManager.addComponent(PartyHelper);
