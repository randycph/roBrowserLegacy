/**
 * UI/Components/Escape/Escape.js
 *
 * Game Escape window, manage options
 *
 * This file is part of ROBrowser, (http://www.robrowser.com/).
 *
 * @author Vincent Thibault
 */

import KEYS from 'Controls/KeyEventHandler.js';
import UIManager from 'UI/UIManager.js';
import GUIComponent from 'UI/GUIComponent.js';
import SoundOption from 'UI/Components/SoundOption/SoundOption.js';
import GraphicsOption from 'UI/Components/GraphicsOption/GraphicsOption.js';
import ShortCutOption from 'UI/Components/ShortCutOption/ShortCutOption.js';
import htmlText from './Escape.html?raw';
import cssText from './Escape.css?raw';
import { centerPanel, keepPanelInViewport, RPG_WINDOW_LAYER } from 'UI/Components/RpgPanel.js?v=item-foreground';

const Escape = new GUIComponent('Escape', cssText);
Escape.setStackLayer(RPG_WINDOW_LAYER);
Escape.captureKeyEvents = true;
Escape.mouseMode = GUIComponent.MouseMode.STOP;
Escape.needFocus = true;
Escape.render = () => htmlText;
Escape._setupScrollbars = function setupScrollbars() {};

function getSettingsComponents() {
	return { graphics: GraphicsOption, sound: SoundOption, hotkeys: ShortCutOption };
}

const embeddedStyle = `
	:host([data-settings-embedded]) { position: relative !important; inset: auto !important; width: 100% !important; height: auto !important; display: block; }
	:host([data-settings-embedded]) #GraphicsOption,
	:host([data-settings-embedded]) #SoundOption,
	:host([data-settings-embedded]) #ShortCutOption { position: relative; width: 100%; height: auto; border: 0; background: transparent; color: #273956; font: inherit; }
	:host([data-settings-embedded]) :is(.titlebar, .game-window-backdrop) { display: none !important; }
	:host([data-settings-embedded]) .panel { padding: 4px 0; }
	:host([data-settings-embedded]) .tabs, :host([data-settings-embedded]) .tabs-container { display: flex; flex-wrap: wrap; gap: 5px; border: 0; }
	:host([data-settings-embedded]) .tabs button {
		width: auto !important;
		min-width: 0;
		height: auto !important;
		padding: 4px 6px !important;
		border: 1px solid #cad5e8 !important;
		border-radius: 8px !important;
		background: #f5f8fe;
		color: #273956;
		font: inherit;
		cursor: pointer;
	}
	:host([data-settings-embedded]) .tabs button.selected,
	:host([data-settings-embedded]) .tabs button.selectedtab {
		background: #497bb9;
		color: white;
	}
	:host([data-settings-embedded]) table { width: 100%; table-layout: fixed; border-collapse: collapse; color: #273956; }
	:host([data-settings-embedded]) td { padding: 4px 3px; border-color: #cad5e8; overflow-wrap: anywhere; }
	:host([data-settings-embedded]) #GraphicsOption td[style] { display: table-cell !important; width: auto !important; }
	:host([data-settings-embedded]) #GraphicsOption label[style] { box-sizing: border-box; max-width: 100%; margin-right: 3px !important; }
	:host([data-settings-embedded]) select { max-width: 100%; padding: 3px; border: 1px solid #cad5e8; border-radius: 6px; background: #f5f8ff; color: #273956; font: inherit; }
	:host([data-settings-embedded]) input[type=range] { max-width: 100%; accent-color: #497bb9; }
	:host([data-settings-embedded]) input[type=checkbox] { accent-color: #497bb9; }
	:host([data-settings-embedded]) #ShortCutOption .panel .button {
		position: static;
		width: auto;
		min-width: 0;
		height: 28px;
		margin: 5px 4px 0 0;
		padding: 3px 7px;
		border: 1px solid #cad5e8;
		border-radius: 10px;
		background: #f8f9fc !important;
		color: #273956;
		font: inherit;
	}
	:host([data-settings-embedded]) #ShortCutOption .panel .button.close { display: none; }
`;

function stopHotkeyCapture() {
	if (ShortCutOption._host?.hasAttribute('data-settings-embedded') && ShortCutOption.isCapturing) {
		ShortCutOption.isCapturing = false;
		ShortCutOption.getRoot().querySelector('td.selected')?.classList.remove('selected');
	}
}

function closeSettings() {
	if (!Escape._host.classList.contains('settings-open')) {
		return;
	}

	const root = Escape.getRoot();
	root.activeElement?.blur();
	stopHotkeyCapture();
	for (const component of Object.values(getSettingsComponents())) {
		if (component._host?.hasAttribute('data-settings-embedded')) {
			component.remove();
			component._host.removeAttribute('data-settings-embedded');
			component._host.style.display = '';
		}
	}
	root.querySelector('.settings-screen').hidden = true;
	root.querySelector('.container').hidden = false;
	root.querySelector('.popup-title').textContent = 'Game Options';
	root.querySelector('.close').setAttribute('aria-label', 'Close Game Options');
	root.querySelector('.settings').setAttribute('aria-expanded', 'false');
	Escape._host.classList.remove('settings-open');
	centerPanel(Escape._host);
}

function showSettingsTab(name) {
	const root = Escape.getRoot();
	const container = root.querySelector('.settings-content');
	const components = getSettingsComponents();
	const component = components[name];

	if (name !== 'hotkeys') {
		stopHotkeyCapture();
	}
	for (const button of root.querySelectorAll('[data-settings-tab]')) {
		button.setAttribute('aria-pressed', String(button.dataset.settingsTab === name));
	}
	for (const [key, entry] of Object.entries(components)) {
		if (entry._host?.hasAttribute('data-settings-embedded')) {
			entry._host.style.display = key === name ? '' : 'none';
		}
	}

	const macroEditor = root.querySelector('.settings-macro-editor');
	macroEditor.hidden = name !== 'macros';
	if (name === 'macros') {
		const shortcuts = UIManager.getComponent('ShortCuts');
		for (const input of macroEditor.querySelectorAll('input')) {
			input.value = shortcuts.getMacroText(Number(input.dataset.macroIndex));
		}
	} else if (component && !component._host?.hasAttribute('data-settings-embedded')) {
		if (component._host?.isConnected) {
			component.remove();
		}
		component.prepare();
		const childRoot = component.getRoot();
		if (!childRoot.querySelector('style[data-settings-embedded]')) {
			const style = document.createElement('style');
			style.dataset.settingsEmbedded = '';
			style.textContent = embeddedStyle;
			childRoot.append(style);
		}
		component._host.setAttribute('data-settings-embedded', '');
		component.append(container);
		component._host.style.display = '';
		if (name === 'hotkeys') {
			for (const [selector, label] of [['.button.reset', 'Reset'], ['.button.ok', 'Apply'], ['.button.cancel', 'Cancel']]) {
				childRoot.querySelector(selector).textContent = label;
			}
		}
	}
	container.scrollTop = 0;
}

function openSettings() {
	const root = Escape.getRoot();
	root.querySelector('.container').hidden = true;
	root.querySelector('.settings-screen').hidden = false;
	root.querySelector('.popup-title').textContent = 'Settings';
	root.querySelector('.close').setAttribute('aria-label', 'Close Settings');
	root.querySelector('.settings').setAttribute('aria-expanded', 'true');
	Escape._host.classList.add('settings-open');
	showSettingsTab('graphics');
	centerPanel(Escape._host);
	root.querySelector('[data-settings-tab="graphics"]').focus();
}

function backToOptions() {
	closeSettings();
	Escape.getRoot().querySelector('.settings').focus();
}

function hideOptions() {
	closeSettings();
	Escape._host.style.display = 'none';
}

function showOptions() {
	Escape._host.style.display = '';
	centerPanel(Escape._host);
	Escape.focus();
}

Escape.init = function init() {
	const root = this.getRoot();
	const macroFields = root.querySelector('.settings-macro-fields');
	for (const index of [1, 2, 3, 4, 5, 6, 7, 8, 9, 0]) {
		const label = document.createElement('label');
		const text = document.createElement('span');
		text.textContent = `Macro ${index}`;
		const input = document.createElement('input');
		input.type = 'text';
		input.dataset.macroIndex = String(index);
		input.addEventListener('blur', () => {
			UIManager.getComponent('ShortCuts').setMacroText(index, input.value);
		});
		label.append(text, input);
		macroFields.append(label);
	}

	this.draggable('.popup-heading');
	keepPanelInViewport(this._host);

	const backdrop = root.querySelector('.options-backdrop');
	for (const type of ['touchstart', 'touchmove', 'touchend', 'touchcancel', 'mousedown', 'mouseup', 'click']) {
		backdrop.addEventListener(type, event => event.stopPropagation(), { passive: true });
	}

	root.querySelector('.close').addEventListener('click', hideOptions);
	root.querySelector('.cancel').addEventListener('click', hideOptions);
	root.querySelector('.settings').addEventListener('click', openSettings);
	for (const button of root.querySelectorAll('[data-settings-tab]')) {
		button.addEventListener('click', () => showSettingsTab(button.dataset.settingsTab));
	}
	for (const button of root.querySelectorAll('.settings-back, .settings-done')) {
		button.addEventListener('click', backToOptions);
	}
	for (const [selector, callback] of [
		['.resurection', 'onResurectionRequest'],
		['.savepoint', 'onReturnSavePointRequest'],
		['.charselect', 'onCharSelectionRequest'],
		['.exit', 'onExitRequest']
	]) {
		root.querySelector(selector).addEventListener('click', () => this[callback]());
	}
	this.resetMenu();
};

Escape.onAppend = function onAppend() {
	this._host.style.display = 'none';
};

Escape.onRemove = function onRemove() {
	this.resetMenu();
};

Escape.toggle = function toggle() {
	if (!this._host?.isConnected) {
		this.append();
	}
	if (this._host.style.display === 'none') {
		showOptions();
	} else {
		hideOptions();
	}
};

Escape.onKeyDown = function onKeyDown(event) {
	if (ShortCutOption.isCapturing) {
		return;
	}
	const isEscape = event.which === KEYS.ESCAPE || event.key === 'Escape';
	if (this._host.style.display === 'none') {
		if (isEscape) {
			showOptions();
		}
		return;
	}
	if (isEscape) {
		if (this._host.classList.contains('settings-open')) {
			backToOptions();
		} else {
			hideOptions();
		}
		event.preventDefault();
		event.stopImmediatePropagation();
	} else if (this.isEditableFocused() || event.composedPath()[0]?.matches?.('input, select, textarea')) {
		event.stopImmediatePropagation();
	}
};

Escape.showDeathMenu = function showDeathMenu(hasSiegfried) {
	closeSettings();
	const root = this.getRoot();
	root.querySelector('.settings').hidden = true;
	root.querySelector('.savepoint').hidden = false;
	root.querySelector('.resurection').hidden = !hasSiegfried;
	showOptions();
};

Escape.resetMenu = function resetMenu() {
	hideOptions();
	const root = this.getRoot();
	root.querySelector('.settings').hidden = false;
	for (const button of root.querySelectorAll('.resurection, .savepoint')) {
		button.hidden = true;
	}
};

Escape.onResurectionRequest = function onResurectionRequest() {};
Escape.onExitRequest = function onExitRequest() {};
Escape.onReturnSavePointRequest = function onReturnSavePointRequest() {};
Escape.onCharSelectionRequest = function onCharSelectionRequest() {};

export default UIManager.addComponent(Escape);
