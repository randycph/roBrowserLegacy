import { describe, it, expect, vi } from 'vitest';
import { updateBankaiLightning, clearBankaiLightning } from '../../src/Renderer/Entity/BankaiLightning.js';

function character(robe) {
	return { _robe: robe, attachments: { add: vi.fn(), remove: vi.fn() } };
}

describe('Bankai lightning lifecycle', () => {
	it.each([30003, 30004])('starts a looping character attachment for robe %i', look => {
		const entity = character(look);
		updateBankaiLightning(entity, look);
		const effect = entity.attachments.add.mock.calls[0][0];
		expect(effect).toMatchObject({ uid: 'bankai-black-lightning', frame: 0, repeat: true, renderBefore: true });
		expect(effect.isValid()).toBe(true);
	});
	it('removes the effect and invalidates a pending load when unequipped', () => {
		const entity = character(30004);
		updateBankaiLightning(entity, 30004);
		const pending = entity.attachments.add.mock.calls[0][0];
		entity._robe = 30002;
		updateBankaiLightning(entity, 30002);
		expect(entity.attachments.add).toHaveBeenCalledTimes(1);
		expect(entity.attachments.remove).toHaveBeenLastCalledWith('bankai-black-lightning');
		expect(pending.isValid()).toBe(false);
	});
	it('invalidates old pending loads when re-equipped or cleaned up', () => {
		const entity = character(30004);
		updateBankaiLightning(entity, 30004);
		const first = entity.attachments.add.mock.calls[0][0];
		updateBankaiLightning(entity, 30004);
		const second = entity.attachments.add.mock.calls[1][0];
		expect(first.isValid()).toBe(false);
		expect(second.isValid()).toBe(true);
		clearBankaiLightning(entity);
		expect(second.isValid()).toBe(false);
	});
});
