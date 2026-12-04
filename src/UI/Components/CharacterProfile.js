import BasicInfo from 'UI/Components/BasicInfo/BasicInfo.js';
import MonsterTable from 'DB/Monsters/MonsterTable.js';
import Session from 'Engine/SessionStorage.js';

export function renderCharacterHeader(id, title, closeLabel = title) {
	return `<header class="status-header popup-heading">
		<h2 id="${id}" class="popup-title">${title}</h2>
		<button class="close" type="button" aria-label="Close ${closeLabel}">×</button>
	</header>`;
}

export function renderCharacterProfile() {
	return `<div class="profile">
	<canvas class="portrait" width="96" height="96" aria-label="Character portrait"></canvas>
	<div class="identity">
		<strong class="character-name"></strong>
		<span class="character-job"></span>
	</div>
	<div class="experience" aria-label="Character experience">
		<div class="experience-row" data-exp="base">
			<strong data-level></strong>
			<div class="exp-track" role="progressbar" aria-label="Base experience" aria-valuemin="0" aria-valuemax="100">
				<div class="exp-fill"></div>
				<span class="exp-value"></span>
			</div>
		</div>
		<div class="experience-row" data-exp="job">
			<strong data-level></strong>
			<div class="exp-track" role="progressbar" aria-label="Job experience" aria-valuemin="0" aria-valuemax="100">
				<div class="exp-fill"></div>
				<span class="exp-value"></span>
			</div>
		</div>
	</div>
</div>`;
}

function renderExperience(root, type, label, level, current, required) {
	const row = root.querySelector(`[data-exp="${type}"]`);
	row.querySelector('[data-level]').textContent = `${label} Lv. ${level ?? '—'}`;
	const track = row.querySelector('.exp-track');
	const valid = Number.isFinite(current) && current >= 0 && required > 1;
	const percent = valid ? Math.max(0, Math.min(100, current * 100 / required)) : 0;
	if (valid) {
		track.setAttribute('aria-valuenow', percent.toFixed(1));
	} else {
		track.removeAttribute('aria-valuenow');
	}
	track.querySelector('.exp-fill').style.width = `${percent}%`;
	track.querySelector('.exp-value').textContent = valid ? `${percent.toFixed(1)}%` : '—';
}

export function updateCharacterProfile(root) {
	const entity = Session.Entity;
	root.querySelector('.character-name').textContent = entity?.display?.name || '';
	root.querySelector('.character-job').textContent = MonsterTable[entity?.job] || '';
	renderExperience(root, 'base', 'Base', entity?.clevel, BasicInfo.base_exp, BasicInfo.base_exp_next);
	renderExperience(root, 'job', 'Job', entity?.joblevel, BasicInfo.job_exp, BasicInfo.job_exp_next);

	// Use the HUD's portrait of the equipped character to share its sprite rendering.
	const portrait = document.querySelector('.mobile-profile-avatar canvas');
	const canvas = root.querySelector('.portrait');
	const context = canvas.getContext('2d');
	context?.clearRect(0, 0, canvas.width, canvas.height);
	if (context && portrait) {
		context.imageSmoothingEnabled = false;
		context.drawImage(portrait, 0, 0, canvas.width, canvas.height);
	}
}
