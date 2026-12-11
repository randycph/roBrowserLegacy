import { describe, expect, it, vi } from 'vitest';
import { clearBaryonChakra, updateBaryonChakra } from '../../src/Renderer/Entity/BaryonChakra.js';
import { updateBankaiLightning } from '../../src/Renderer/Entity/BankaiLightning.js';

describe('Baryon costume effect', () => {
	it('loops behind the wearer and survives unrelated outfit changes', () => {
		const entity = { _robe: 30012, _costumeLook: 30004, attachments: { add: vi.fn(), remove: vi.fn() } };
		updateBaryonChakra(entity, 30012);
		const effect = entity.attachments.add.mock.calls[0][0];
		expect(effect).toMatchObject({ repeat: true, delay: 130, renderBefore: true });
		entity._costumeLook = 30002;
		expect(effect.isValid()).toBe(true);
		entity._robe = 0;
		expect(effect.isValid()).toBe(false);
		clearBaryonChakra(entity);
		expect(entity.attachments.remove).toHaveBeenCalledWith('baryon-chakra');
	});

	it('keeps Bankai lightning and Baryon chakra independent', () => {
		const entity = { _robe: 30012, _costumeLook: 30004, attachments: { add: vi.fn(), remove: vi.fn() } };
		updateBankaiLightning(entity, entity._costumeLook);
		updateBaryonChakra(entity, entity._robe);
		const lightning = entity.attachments.add.mock.calls[0][0];
		const chakra = entity.attachments.add.mock.calls[1][0];
		expect(lightning.isValid()).toBe(true);
		expect(chakra.isValid()).toBe(true);
		entity._robe = 0;
		expect(lightning.isValid()).toBe(true);
		expect(chakra.isValid()).toBe(false);
	});

	it('invalidates an older asynchronous load after a garment change', () => {
		const entity = { _robe: 30012, attachments: { add: vi.fn(), remove: vi.fn() } };
		updateBaryonChakra(entity, 30012);
		const pending = entity.attachments.add.mock.calls[0][0];
		entity._robe = 3;
		updateBaryonChakra(entity, 3);
		expect(pending.isValid()).toBe(false);
		expect(entity.attachments.add).toHaveBeenCalledTimes(1);
	});
});
