import DB from 'DB/DBManager.js';
import SelfBuffs from './SelfBuffs.js?v=selfbuff1';
import StatusIcons from 'UI/Components/StatusIcons/StatusIcons.js';
import MonsterNames from 'DB/Monsters/MonsterNameTable.js';
import MapSpawns from './MapSpawns.js?v=mapmobs1';
import MapRenderer from 'Renderer/MapRenderer.js';
import Altitude from 'Renderer/Map/Altitude.js';
import { withinRadius, pathWithinRadius, closestAllowed } from './Roaming.js?v=combat2';
import Session from 'Engine/SessionStorage.js';
import EntityManager from 'Renderer/EntityManager.js';
import PathFinding from 'Utils/PathFinding.js';
import Network from 'Network/NetworkManager.js';
import PACKET from 'Network/PacketStructure.js';
import PACKETVER from 'Network/PacketVerManager.js';
import Inventory from 'UI/Components/Inventory/Inventory.js';
import SkillList from 'UI/Components/SkillList/SkillList.js';
import AutoLoot from 'UI/Components/AutoLoot/AutoLoot.js';
import GUIComponent from 'UI/GUIComponent.js';
import UIManager from 'UI/UIManager.js';
import htmlText from './AutoCombat.html?raw';
import cssText from './AutoCombat.css?raw';
import { centerPanel, keepPanelInViewport, RPG_WINDOW_LAYER } from '../RpgPanel.js';

const AutoCombat = new GUIComponent('AutoCombat', cssText);
AutoCombat.render = () => htmlText;
AutoCombat.captureKeyEvents = true;
AutoCombat.setStackLayer?.(RPG_WINDOW_LAYER);
// Keep the browser's native touch scrolling for the settings and option lists.
AutoCombat._setupScrollbars = function setupScrollbars() {};
let running = false, mapReady = false, timer = null, lastAttack = 0, lastSkill = 0, lastPotion = 0, lastTarget = 0;
let queuedAttack = null;
let settings = {}, skillIndex = 0, origin = null, lastRoam = 0;
const buffAttempts = new Map();
let lastBuffCast = 0;
const chosenMonsters = new Set();
let selectionMap = '';
const blockedTargets = new Map();
let targetProgress = null;
let preferenceKey = '', saved = {}, transitioning = false, awaitingFly = false, flyRequestedAt = 0, lastFly = 0;
const defaults = { radius: '10', monsterMode: 'all', skill: false, skillIds: [], buffs: false, buffIds: [], buffLevel: '1', level: '1', interval: '3', recovery: false, potion: '', resource: 'hp', threshold: '50', fly: false, flyThreshold: '20', monstersByMap: {} };
function characterKey() { return `ragnarokforever.autocombat.${Session.AID}.${Session.GID}`; }
function loadPreferences() {
 const key = characterKey(); if (key === preferenceKey) return;
 preferenceKey = key; let stored = {};
 try { stored = JSON.parse(localStorage.getItem(key) || '{}') || {}; } catch (_) { stored = {}; }
 saved = { ...defaults, ...stored, monstersByMap: stored.monstersByMap && typeof stored.monstersByMap === 'object' ? stored.monstersByMap : {} };
 selectionMap = ''; chosenMonsters.clear();
 const r = root();
 for (const [selector, key] of [['.radius','radius'],['.monster-mode','monsterMode'],['.level','level'],['.interval','interval'],['.resource','resource'],['.threshold','threshold'],['.fly-threshold','flyThreshold'],['.buff-level','buffLevel']]) r.querySelector(selector).value = saved[key];
 for (const [selector, key] of [['.auto-skill','skill'],['.auto-recovery','recovery'],['.auto-fly','fly'],['.auto-buff','buffs']]) r.querySelector(selector).checked = !!saved[key];
 r.querySelector('.skill').replaceChildren(); r.querySelector('.buffs').replaceChildren(); r.querySelector('.potion').replaceChildren();
 updateOptions();
}
function savePreferences() {
 if (!preferenceKey) return;
 const r = root();
 for (const [selector, key] of [['.radius','radius'],['.monster-mode','monsterMode'],['.level','level'],['.interval','interval'],['.resource','resource'],['.threshold','threshold'],['.fly-threshold','flyThreshold'],['.buff-level','buffLevel']]) saved[key] = r.querySelector(selector).value;
 for (const [selector, key] of [['.auto-skill','skill'],['.auto-recovery','recovery'],['.auto-fly','fly'],['.auto-buff','buffs']]) saved[key] = r.querySelector(selector).checked;
 const skill = r.querySelector('.skill'); if (skill.options.length) saved.skillIds = [...skill.selectedOptions].map(option => option.value);
 const buffs = r.querySelector('.buffs'); if (buffs.options.length) saved.buffIds = [...buffs.selectedOptions].map(option => option.value);
 const potion = r.querySelector('.potion'); if (potion.options.length) saved.potion = potion.value;
 if (selectionMap) saved.monstersByMap[selectionMap] = [...chosenMonsters];
 try { localStorage.setItem(preferenceKey, JSON.stringify(saved)); } catch (_) { /* Storage is optional. */ }
}
const number = (value, fallback, min, max) => Math.max(min, Math.min(max, Number(value) || fallback));
const root = () => AutoCombat.getRoot();
function state(message) { if (AutoCombat._host) root().querySelector('.status').textContent = message; }
function selectedItem(id) { return Inventory.getItemById(Number(id)); }
function useItem(id) { const item = selectedItem(id); if (!item || item.count <= 0) return false; Inventory.useItem(item); return true; }
function syncButtons() { if (!AutoCombat._host) return; root().querySelector('.start').disabled = running; root().querySelector('.stop').disabled = !running; }
function clearAttack(sendCancel = false) {
 if (queuedAttack && Session.moveAction === queuedAttack) Session.moveAction = null;
 if (sendCancel && lastTarget && mapReady && Session.Playing) Network.sendPacket(new PACKET.CZ.CANCEL_LOCKON());
 queuedAttack = null;
 lastTarget = lastAttack = 0;
}
function stop(message = 'Stopped') { clearAttack(true); transitioning = false; awaitingFly = false; running = false; clearInterval(timer); timer = null; targetProgress = null; blockedTargets.clear(); buffAttempts.clear(); lastBuffCast = 0; syncButtons(); state(message); }
function healthPercent(life, name) { const current = life?.[name], max = life?.[name + '_max']; return max > 0 && current >= 0 ? 100 * current / max : null; }
function normalizeMap(map) {
 return String(map || '').replace(/\.(?:gat|rsw)$/i, '').toLowerCase();
}

function startCombat() {
 stop();
 lastFly = 0;
 origin = { x: Math.round(Session.Entity.position[0]), y: Math.round(Session.Entity.position[1]) };
 running = true;
 lastAttack = lastSkill = lastPotion = lastTarget = skillIndex = lastRoam = 0;
 syncButtons();
 state('Running');
 timer = setInterval(tick, 500);
 tick();
}

function tick() {
 if (!running || !mapReady || !Session.Playing || !Session.Entity) return;
 const player = Session.Entity, hp = healthPercent(player.life, 'hp'), sp = healthPercent(player.life, 'sp'), now = Date.now();
 if (player.action === player.ACTION.DIE || hp === 0) { stop('Stopped: character defeated'); return; }
 if (awaitingFly) {
  if (now - flyRequestedAt > 8000) stop('Stopped: Fly Wing did not teleport');
  return;
 }
 if (settings.fly && hp !== null && hp < settings.flyThreshold && now - lastFly >= 15000) {
  clearAttack(true);
  if (!useItem(601)) { stop('Stopped: no Fly Wings'); return; }
  awaitingFly = true; flyRequestedAt = now; lastFly = now; state('Waiting for Fly Wing'); return;
 }
 const value = settings.resource === 'sp' ? sp : hp;
 if (settings.recovery && value !== null && value < settings.threshold && now - lastPotion >= 2000) {
  if (!useItem(settings.potion)) { stop('Stopped: selected potion unavailable'); return; }
  lastPotion = now; return;
 }
 if (!origin || !withinRadius(Math.round(player.position[0]), Math.round(player.position[1]), origin, settings.radius)) { stop('Stopped: outside roaming area'); return; }
 if (settings.buffs && now - lastBuffCast >= 2000) {
  for (const id of settings.buffIds) {
   const skill = SkillList.getSkillById(id), status = SelfBuffs[id];
   if (!skill || !skill.level || status === undefined || !(skill.type & (4 | 16))) { stop('Stopped: selected buff unavailable'); return; }
   if (StatusIcons.hasStatus(status) || now - (buffAttempts.get(id) || 0) < 6000) continue;
   buffAttempts.set(id, now); lastBuffCast = now;
   clearAttack(true);
   SkillList.onUseSkill(id, Math.min(settings.buffLevel, skill.level), player.GID);
   state('Running: casting self buff'); return;
  }
 }
 for (const [gid, until] of blockedTargets) if (now >= until) blockedTargets.delete(gid);
 const entities = []; EntityManager.forEach(entity => { if (!blockedTargets.has(entity.GID)) entities.push(entity); });
 const hasAllowedPath = entity => {
  const route = []; const count = PathFinding.search(player.position[0] | 0, player.position[1] | 0, entity.position[0] | 0, entity.position[1] | 0, 0, route);
  return pathWithinRadius(route, count, origin, settings.radius);
 };
 const current = lastTarget ? entities.find(entity => entity.GID === lastTarget) : null;
 const target = (current && closestAllowed([current], player, origin, settings.radius, settings.monsters, hasAllowedPath)) ||
  closestAllowed(entities, player, origin, settings.radius, settings.monsters, hasAllowedPath);
 if (!target) {
  clearAttack(true);
  state('Running: roaming for monsters');
  if (player.action === player.ACTION.WALK || now - lastRoam < 3500) return;
  lastRoam = now;
  for (let attempt = 0; attempt < 16; attempt++) {
   const x = origin.x + Math.floor(Math.random() * (2 * settings.radius + 1)) - settings.radius;
   const y = origin.y + Math.floor(Math.random() * (2 * settings.radius + 1)) - settings.radius;
   if (!withinRadius(x, y, origin, settings.radius) || !(Altitude.getCellType(x, y) & Altitude.TYPE.WALKABLE)) continue;
   const route = []; const count = PathFinding.search(player.position[0] | 0, player.position[1] | 0, x, y, 0, route);
   if (count < 2 || !pathWithinRadius(route, count, origin, settings.radius)) continue;
   Session.moveAction = null;
   const move = PACKETVER.value >= 20180307 ? new PACKET.CZ.REQUEST_MOVE2() : new PACKET.CZ.REQUEST_MOVE();
   move.dest[0] = route[(count - 1) * 2]; move.dest[1] = route[(count - 1) * 2 + 1]; Network.sendPacket(move); return;
  }
  return;
 }
 const px = Math.round(player.position[0]), py = Math.round(player.position[1]);
 const targetHP = target.life?.hp >= 0 ? target.life.hp : null;
 const hitTick = target._deathSyncTick || 0;
 if (!targetProgress || targetProgress.gid !== target.GID) {
  targetProgress = { gid: target.GID, x: px, y: py, hp: targetHP, hitTick, since: now };
 } else if (px !== targetProgress.x || py !== targetProgress.y || (targetHP !== null && targetHP !== targetProgress.hp) || hitTick !== targetProgress.hitTick || target.action === target.ACTION.HURT) {
  Object.assign(targetProgress, { x: px, y: py, hp: targetHP, hitTick, since: now });
 } else if (now - targetProgress.since >= 12000) {
  blockedTargets.set(target.GID, now + 15000); targetProgress = null; clearAttack(true);
  state('Running: skipping unreachable monster'); return;
 }
 if (settings.skill && now - lastSkill >= settings.interval * 1000) {
  const skill = SkillList.getSkillById(settings.skillIds[skillIndex % settings.skillIds.length]);
  if (!skill || !skill.level || !(skill.type & 1)) { stop('Stopped: selected skill unavailable'); return; }
  const skillPath = []; const skillRange = (skill.attackRange || player.attack_range || 1) + 1;
  const skillCount = PathFinding.search(player.position[0] | 0, player.position[1] | 0, target.position[0] | 0, target.position[1] | 0, skillRange, skillPath);
  if (!pathWithinRadius(skillPath, skillCount, origin, settings.radius)) { blockedTargets.set(target.GID, now + 15000); targetProgress = null; clearAttack(true); return; }
  clearAttack(true);
  SkillList.onUseSkill(skill.SKID, Math.min(settings.level, skill.level), target.GID);
  skillIndex++; lastSkill = now; state('Running: using skill'); return;
 }
 if (target.GID === lastTarget) {
  const retryDelay = Math.max(1200, (player.attack_speed || 0) * 3);
  const recentHit = player.lastNormalAttackTarget === lastTarget && now - player.lastNormalAttackAt < retryDelay;
  const approaching = queuedAttack && Session.moveAction === queuedAttack && player.action === player.ACTION.WALK;
  if (recentHit || approaching || now - lastAttack < retryDelay) return;
 }
 const path = [];
 const count = PathFinding.search(player.position[0] | 0, player.position[1] | 0, target.position[0] | 0, target.position[1] | 0, player.attack_range + 1, path);
 if (!pathWithinRadius(path, count, origin, settings.radius)) { blockedTargets.set(target.GID, now + 15000); targetProgress = null; clearAttack(true); return; }
 const attack = PACKETVER.value >= 20180307 ? new PACKET.CZ.REQUEST_ACT2() : new PACKET.CZ.REQUEST_ACT();
 clearAttack(count >= 2);
 attack.action = 7; attack.targetGID = target.GID;
 if (count < 2) Network.sendPacket(attack);
 else { queuedAttack = Session.moveAction = attack; const move = PACKETVER.value >= 20180307 ? new PACKET.CZ.REQUEST_MOVE2() : new PACKET.CZ.REQUEST_MOVE(); move.dest[0] = path[(count - 1) * 2]; move.dest[1] = path[(count - 1) * 2 + 1]; Network.sendPacket(move); }
 lastTarget = target.GID; lastAttack = now; state('Running: attacking');
}
function renderMonsters() {
 const list = root().querySelector('.monster-list');
 const currentMap = String(MapRenderer.currentMap || '').replace(/\.(?:gat|rsw)$/i, '').toLowerCase();
 if (currentMap !== selectionMap) { chosenMonsters.clear(); selectionMap = currentMap; for (const id of saved.monstersByMap?.[currentMap] || []) chosenMonsters.add(Number(id)); root().querySelector('.monster-search').value = ''; }
 const filter = root().querySelector('.monster-search').value.trim().toLowerCase();
 const monsters = new Map((MapSpawns[currentMap] || []).map(id => [Number(id), MonsterNames[id] || `Monster #${id}`]));
 EntityManager.forEach(entity => {
  if (entity.objecttype !== Session.Entity?.constructor.TYPE_MOB || entity.remove_tick !== 0) return;
  const id = Number(entity._job);
  if (id > 0 && !monsters.has(id)) monsters.set(id, MonsterNames[id] || entity.display?.name || `Monster #${id}`);
 });
 const entries = [...monsters].filter(([id, name]) => String(name).toLowerCase().includes(filter) || String(id).includes(filter)).sort((a, b) => String(a[1]).localeCompare(String(b[1])));
 list.replaceChildren();
 for (const [id, name] of entries) { const option = new Option(name, String(id)); option.selected = chosenMonsters.has(id); list.add(option); }
 root().querySelector('.monster-availability').textContent = monsters.size ? `${monsters.size} monster types on this map` : 'No known monsters on this map';
 root().querySelector('.monster-count').textContent = `${chosenMonsters.size} selected`;
 renderMonsterCards();
}

function renderMonsterCards() {
 const r = root();
 const cards = r.querySelector('.monster-cards');
 const list = r.querySelector('.monster-list');
 cards.replaceChildren();
 for (const option of list.options) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'monster-card';
  button.classList.toggle('selected', option.selected);
  button.setAttribute('aria-pressed', String(option.selected));
  const name = document.createElement('span');
  name.textContent = option.textContent;
  button.append(name);
  button.addEventListener('click', () => {
   option.selected = !option.selected;
   list.dispatchEvent(new Event('change', { bubbles: true }));
   renderMonsterCards();
  });
  cards.append(button);
 }
}

function renderSkillChoices(select, list) {
	const buttons = Array.from(select.options, option => {
		const button = document.createElement('button');
		button.type = 'button';
		button.textContent = option.textContent;
		button.setAttribute('aria-pressed', String(option.selected));
		button.addEventListener('click', () => {
			option.selected = !option.selected;
			button.setAttribute('aria-pressed', String(option.selected));
			select.dispatchEvent(new Event('change', { bubbles: true }));
		});
		return button;
	});
	list.replaceChildren(...buttons);
}

function updateSelectionSummaries() {
 const r = root();
 for (const [selector, summary, empty] of [
  ['.skill', '.skill-summary', 'No skills selected'],
  ['.buffs', '.buff-summary', 'No buffs selected']
 ]) {
  const selected = [...r.querySelector(selector).selectedOptions];
  r.querySelector(summary).textContent = selected.length ? `${selected.length} selected` : empty;
 }
}
function updateOptions() {
 root().querySelector('.monster-options').hidden = root().querySelector('.monster-mode').value !== 'selected';
 for (const radio of root().querySelectorAll('[name="target-mode"]')) {
  radio.checked = radio.value === root().querySelector('.monster-mode').value;
 }
 for (const [checkbox, section] of [['.auto-skill','.skill-options'],['.auto-buff','.buff-options'],['.auto-recovery','.recovery-options'],['.auto-fly','.fly-options']]) {
  if (!root().querySelector(checkbox).checked) root().querySelector(section).hidden = true;
 }
}
function populate() {
 const r = root(), skills = r.querySelector('.skill'), buffs = r.querySelector('.buffs'), potions = r.querySelector('.potion');
 const oldSkills = new Set(saved.skillIds || []), oldPotion = String(saved.potion || '');
 skills.replaceChildren(); buffs.replaceChildren();
 const learnedSkills = SkillList.getLearnedSkills?.() || [];
 for (const skill of learnedSkills) {
  const id = skill.SKID;
  const label = `${DB.getSkillName(id)} (Lv ${skill.level})`;
  if (skill.type & 1) {
   skills.add(new Option(label, String(id)));
  }
  if (SelfBuffs[id] !== undefined && (skill.type & (4 | 16))) {
   buffs.add(new Option(label, String(id)));
  }
 }
 potions.replaceChildren(new Option('Select a recovery item', ''));
 const found = new Set();
 for (const item of Inventory.list || []) { if (item.type !== 0 || item.count <= 0 || found.has(item.ITID)) continue; found.add(item.ITID); potions.add(new Option(DB.getItemName(item), String(item.ITID))); }
 const oldBuffs = new Set((saved.buffIds || []).map(String));
 for (const id of oldBuffs) if (![...buffs.options].some(option => option.value === id)) buffs.add(new Option(`Unavailable buff #${id}`, id));
 for (const option of buffs.options) option.selected = oldBuffs.has(option.value);
 for (const id of oldSkills) if (![...skills.options].some(option => option.value === String(id))) skills.add(new Option(`Unavailable skill #${id}`, String(id)));
 if (oldPotion && ![...potions.options].some(option => option.value === oldPotion)) potions.add(new Option(`Unavailable item #${oldPotion}`, oldPotion));
 for (const option of skills.options) option.selected = oldSkills.has(option.value); potions.value = oldPotion;
 for (const list of r.querySelectorAll('.combat-choice-list')) {
  renderSkillChoices(r.querySelector(list.dataset.choiceSource), list);
 }
 updateSelectionSummaries();
}
AutoCombat.init = function init() {
 const r = root();
 this.draggable('.titlebar');
 keepPanelInViewport(this._host, () => this._host.style.display !== 'none');

 const backdrop = r.querySelector('.auto-combat-backdrop');
 for (const type of ['touchstart', 'touchmove', 'touchend', 'touchcancel', 'mousedown', 'mouseup', 'click', 'wheel']) {
  backdrop.addEventListener(type, event => event.stopPropagation(), { passive: true });
 }
 const content = r.querySelector('.content');
 for (const type of ['touchstart', 'touchmove', 'touchend', 'touchcancel']) {
  content.addEventListener(type, event => event.stopPropagation(), { passive: true });
 }
 r.querySelector('.close').addEventListener('mousedown', event => event.stopPropagation());
 r.querySelector('.auto-loot').addEventListener('change', event => AutoLoot.setEnabled(event.target.checked));
 r.querySelector('.monster-mode').addEventListener('change', updateOptions);
 for (const radio of r.querySelectorAll('[name="target-mode"]')) {
  radio.addEventListener('change', () => {
   r.querySelector('.monster-mode').value = radio.value;
   updateOptions();
   savePreferences();
  });
 }
 r.querySelector('.choose-monsters').addEventListener('click', () => {
  r.querySelector('.monster-mode').value = 'selected';
  updateOptions();
  savePreferences();
 });
 for (const [buttonSelector, checkboxSelector, sectionSelector] of [
  ['.choose-skills', '.auto-skill', '.skill-options'],
  ['.choose-buffs', '.auto-buff', '.buff-options'],
  ['.choose-recovery', '.auto-recovery', '.recovery-options'],
  ['.choose-fly', '.auto-fly', '.fly-options']
 ]) {
  r.querySelector(buttonSelector).addEventListener('click', () => {
   const checkbox = r.querySelector(checkboxSelector);
   const section = r.querySelector(sectionSelector);
   if (!checkbox.checked) {
    checkbox.checked = true;
    section.hidden = false;
   } else {
    section.hidden = !section.hidden;
   }
   savePreferences();
  });
 }
 for (const selector of ['.skill', '.buffs']) {
  r.querySelector(selector).addEventListener('change', updateSelectionSummaries);
 }
 r.querySelector('.content').addEventListener('click', event => {
  const button = event.target.closest('[data-step]');
  if (!button) return;
  const input = r.querySelector(button.dataset.step);
  const value = Number(input.value) + Number(button.dataset.direction);
  input.value = Math.max(Number(input.min), Math.min(Number(input.max), value));
  input.dispatchEvent(new Event('input', { bubbles: true }));
 });
 r.querySelector('.content').addEventListener('change', event => { if (!event.target.matches('.auto-loot, .monster-search')) savePreferences(); });
 r.querySelector('.content').addEventListener('input', event => { if (event.target.matches('input[type=number]')) savePreferences(); });
 r.querySelector('.monster-search').addEventListener('input', renderMonsters);
 r.querySelector('.monster-list').addEventListener('change', event => {
  for (const option of event.target.options) { const id = Number(option.value); if (option.selected) chosenMonsters.add(id); else chosenMonsters.delete(id); }
  r.querySelector('.monster-count').textContent = `${chosenMonsters.size} selected`;
 });
 r.querySelector('.close').addEventListener('click', () => { this._host.style.display = 'none'; });
 r.querySelector('.cancel').addEventListener('click', () => {
  this._host.style.display = 'none';
 });
 for (const selector of ['.auto-skill','.auto-buff','.auto-recovery','.auto-fly']) r.querySelector(selector).addEventListener('change', updateOptions);
 r.querySelector('.stop').addEventListener('click', () => stop());
 r.querySelector('.start').addEventListener('click', () => {
  if (running) return;
  settings = { radius: number(r.querySelector('.radius').value,10,1,30), monsters: r.querySelector('.monster-mode').value === 'selected' ? new Set(chosenMonsters) : null, buffs: r.querySelector('.auto-buff').checked, buffIds: [...r.querySelector('.buffs').selectedOptions].map(option => Number(option.value)), buffLevel: number(r.querySelector('.buff-level').value,1,1,99), skill: r.querySelector('.auto-skill').checked, skillIds: [...r.querySelector('.skill').selectedOptions].map(option => Number(option.value)), level: number(r.querySelector('.level').value,1,1,99), interval: number(r.querySelector('.interval').value,3,2,60), recovery: r.querySelector('.auto-recovery').checked, potion: Number(r.querySelector('.potion').value), resource: r.querySelector('.resource').value, threshold: number(r.querySelector('.threshold').value,50,1,99), fly: r.querySelector('.auto-fly').checked, flyThreshold: number(r.querySelector('.fly-threshold').value,20,1,99) };
  if (settings.monsters && !settings.monsters.size) { state('Choose at least one monster'); return; }
  if (settings.buffs && (!settings.buffIds.length || settings.buffIds.some(id => { const skill = SkillList.getSkillById(id); return SelfBuffs[id] === undefined || !skill?.level || !(skill.type & (4 | 16)); }))) { state('Choose available self buffs'); return; }
  if (settings.skill && !settings.skillIds.length) { state('Choose a learned attack skill'); return; }
  if (settings.recovery && (!settings.potion || !selectedItem(settings.potion))) { state('Choose an available recovery item'); return; }
  if (settings.skill && settings.skillIds.some(id => { const skill = SkillList.getSkillById(id); return !skill || !skill.level || !(skill.type & 1); })) { state('Selected skill is unavailable'); return; }
  if (settings.fly && !selectedItem(601)) { state('Fly Wings are not in your inventory'); return; }
  if (!mapReady || !Session.Playing) { state('Wait until the map has loaded'); return; }
  savePreferences();
  startCombat();
 });
 updateOptions(); syncButtons();
};
AutoCombat.onAppend = function onAppend() {
	loadPreferences();
	this._host.style.display = 'none';
	root().querySelector('.auto-loot').checked = AutoLoot.getEnabled();
	updateOptions();
	syncButtons();
};

AutoCombat.toggle = function toggle() {
	if (this._host.style.display !== 'none') {
		this._host.style.display = 'none';
		return;
	}

	root().querySelector('.auto-loot').checked = AutoLoot.getEnabled();
	syncButtons();
	populate();
	renderMonsters();
	this._host.style.display = '';
	centerPanel(this._host);
	this.focus();
};

AutoCombat.onKeyDown = function onKeyDown(event) {
	if (this._host.style.display === 'none') {
		return;
	}

	if (event.key === 'Escape') {
		event.stopImmediatePropagation();
		this.toggle();
		return false;
	}

	if (this.isEditableFocused()) {
		event.stopImmediatePropagation();
	}
};

AutoCombat.stop = function () { stop(); };
AutoCombat.mapLoading = function (nextMap) {
 mapReady = false; clearAttack();
 transitioning = running && normalizeMap(nextMap) && normalizeMap(nextMap) === normalizeMap(MapRenderer.currentMap);
 if (running && !transitioning) stop('Stopped: map changed');
 else if (transitioning) { Session.moveAction = null; state('Waiting for teleport'); }
};
AutoCombat.mapReady = function () {
 mapReady = true;
 if (running && transitioning && Session.Entity) {
  origin = { x: Math.round(Session.Entity.position[0]), y: Math.round(Session.Entity.position[1]) };
  targetProgress = null; blockedTargets.clear(); lastTarget = lastAttack = lastRoam = 0; awaitingFly = false; state('Running');
 }
 transitioning = false;
};
AutoCombat.onRemove = function () { mapReady = false; if (!transitioning) stop(); };

AutoCombat.captureForReconnect = function captureForReconnect() {
 if (!running) {
  return null;
 }
 return { map: normalizeMap(MapRenderer.currentMap), settings };
};

AutoCombat.restoreAfterReconnect = function restoreAfterReconnect(combat) {
 if (!combat || !mapReady || !Session.Playing || combat.map !== normalizeMap(MapRenderer.currentMap)) {
  return;
 }
 settings = combat.settings;
 startCombat();
};

export default UIManager.addComponent(AutoCombat);
