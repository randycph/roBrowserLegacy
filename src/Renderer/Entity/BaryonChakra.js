/** Cosmetic chakra that follows the Baryon costume garment. */
const EFFECT_ID = 'baryon-chakra';
const EFFECT_PATH = 'data/sprite/rf_effects/baryon_chakra_v1';
const BARYON_LOOK = 30012;

export function clearBaryonChakra(entity) {
	entity._baryonChakraRevision = (entity._baryonChakraRevision || 0) + 1;
	if (entity.attachments) {
		entity.attachments.remove(EFFECT_ID);
	}
}

export function updateBaryonChakra(entity, garmentLook) {
	clearBaryonChakra(entity);
	if (!entity.attachments || garmentLook !== BARYON_LOOK) {
		return;
	}
	const revision = entity._baryonChakraRevision;
	entity.attachments.add({
		uid: EFFECT_ID,
		completeFile: EFFECT_PATH,
		frame: 0,
		repeat: true,
		delay: 130,
		renderBefore: true,
		ignoreShadow: true,
		isValid: () => entity._baryonChakraRevision === revision && (entity._costumeLook || entity._robe) === garmentLook
	});
}
