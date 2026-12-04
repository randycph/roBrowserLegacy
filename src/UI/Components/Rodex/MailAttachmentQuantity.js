import DB from 'DB/DBManager.js';
import GUIComponent from 'UI/GUIComponent.js';
import UIManager from 'UI/UIManager.js';
import { bindMailBackdrop, trackMailViewport } from './Rodex.js';
import html from './MailAttachmentQuantity.html?raw';
import css from './MailAttachmentQuantity.css?raw';
import mailWindowCss from './MailWindow.css?raw';

const MailAttachmentQuantity = new GUIComponent('MailAttachmentQuantity', mailWindowCss + css);
MailAttachmentQuantity.render = () => html;
MailAttachmentQuantity.mouseMode = GUIComponent.MouseMode.FREEZE;
MailAttachmentQuantity.captureKeyEvents = true;
MailAttachmentQuantity.setStackLayer(2035);

let submitQuantity;

MailAttachmentQuantity.init = function init() {
	const root = this.getRoot();
	bindMailBackdrop(root);
	for (const button of root.querySelectorAll('.close, .cancel')) {
		button.addEventListener('click', () => this.remove());
	}

	root.querySelector('form').addEventListener('submit', event => {
		event.preventDefault();
		const quantity = root.querySelector('input').valueAsNumber;
		const submit = submitQuantity;
		this.remove();
		submit(quantity);
	});
};

MailAttachmentQuantity.open = function open(item, onSubmit) {
	this.append();
	submitQuantity = onSubmit;
	trackMailViewport(this._host);

	const root = this.getRoot();
	const input = root.querySelector('input');
	root.querySelector('.item-name').textContent = DB.getItemInfo(item.ITID)?.identifiedDisplayName ?? '';
	root.querySelector('.available').textContent = `Available: ${item.count}`;
	input.max = String(item.count);
	input.value = input.max;

	if (matchMedia('(pointer: coarse)').matches) {
		root.querySelector('.close').focus();
	} else {
		input.focus();
		input.select();
	}
};

MailAttachmentQuantity.onRemove = function onRemove() {
	submitQuantity = undefined;
};

MailAttachmentQuantity.onKeyDown = function onKeyDown(event) {
	if (event.key === 'Escape') {
		event.stopImmediatePropagation();
		this.remove();
		return false;
	}

	if (this.getRoot().activeElement) {
		event.stopImmediatePropagation();
	}
};

export default UIManager.addComponent(MailAttachmentQuantity);
