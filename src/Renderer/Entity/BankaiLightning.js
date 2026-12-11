/** Manage the cosmetic lightning attached to the two Bankai robe appearances. */
const EFFECT_ID = 'bankai-black-lightning';
const EFFECT_PATH = 'data/sprite/rf_effects/bankai_black_lightning_v2';
const BANKAI_LOOKS = new Set([30003, 30004]);

export function clearBankaiLightning(entity) {
	entity._bankaiLightningRevision = (entity._bankaiLightningRevision || 0) + 1;
	if (entity.attachments) entity.attachments.remove(EFFECT_ID);
}

export function updateBankaiLightning(entity, robeLook) {
	clearBankaiLightning(entity);
	if (!entity.attachments || !BANKAI_LOOKS.has(robeLook)) return;
	const revision = entity._bankaiLightningRevision;
	entity.attachments.add({
		uid: EFFECT_ID,
		completeFile: EFFECT_PATH,
		frame: 0,
		repeat: true,
		delay: 130,
		renderBefore: true,
		ignoreShadow: true,
		isValid: () => entity._bankaiLightningRevision === revision && (entity._costumeLook || entity._robe) === robeLook
	});
}
