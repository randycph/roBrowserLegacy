// applications/shared/importmap.js
(function () {
	const script = document.currentScript || document.querySelector('script[src*="shared/importmap.js"]');
	if (!script) return;

	let projectRoot = script.dataset.projectRoot;
	if (!projectRoot) {
		const splitPoint = script.dataset.projectRootSplit || '/applications/';
		projectRoot = new URL(window.location.href).pathname.split(splitPoint)[0] + '/';
	}
	const xhr = new XMLHttpRequest();
	xhr.open('GET', `${projectRoot}aliases.json`, false);
	xhr.send(null);
	const aliases = JSON.parse(xhr.responseText);

	const imports = { 'src/': `${projectRoot}src/` };
	aliases.dirs.forEach(d => {
		imports[`${d}/`] = `${projectRoot}src/${d}/`;
	});
	Object.keys(aliases.packages).forEach(k => {
		imports[k] = `${projectRoot}${aliases.packages[k]}`;
	});

	Object.assign(imports, {
			'DB/Items/HatTable.js': `${projectRoot}src/DB/Items/HatTable.js?v=six-hats-20261212`,
			'DB/Items/ItemTable.js': `${projectRoot}src/DB/Items/ItemTable.js?v=baryon-ranger-20261212`,
			'DB/Items/RobeTable.js': `${projectRoot}src/DB/Items/RobeTable.js?v=baryon-cloak-20261212`,
			'Renderer/Entity/EntityView.js': `${projectRoot}src/Renderer/Entity/EntityView.js?v=baryon-pants-v3-20261212`,
			[`${projectRoot}src/Renderer/Entity/EntityView.js`]: `${projectRoot}src/Renderer/Entity/EntityView.js?v=baryon-pants-v3-20261212`,
			'Renderer/Entity/EntityRender.js': `${projectRoot}src/Renderer/Entity/EntityRender.js?v=hokage-hat-fix-20261211`,
			[`${projectRoot}src/Renderer/Entity/EntityRender.js`]: `${projectRoot}src/Renderer/Entity/EntityRender.js?v=hokage-hat-fix-20261211`,

			'UI/Common.css?raw': `${projectRoot}src/UI/Common.css?raw&v=mailcards20261119`,

			'UI/Components/Rodex/Rodex.js': `${projectRoot}src/UI/Components/Rodex/Rodex.js?v=mailscroll20261123`,
			'UI/Components/Rodex/ReadRodex.js': `${projectRoot}src/UI/Components/Rodex/ReadRodex.js?v=mailpicker20261126`,

			'Network/NetworkManager.js': `${projectRoot}src/Network/NetworkManager.js?v=npcshop2`,

			'Network/PacketRegister.js': `${projectRoot}src/Network/PacketRegister.js?v=npcshop2`,

			'UI/Components/CharSelect/CharSelect.js': `${projectRoot}src/UI/Components/CharSelect/CharSelect.js?v=carousel8`,

			'UI/Components/CheckAttendance/CheckAttendance.js': `${projectRoot}src/UI/Components/CheckAttendance/CheckAttendance.js?v=dailypolish20261119`,
			'UI/Components/Refine/Refine.js': `${projectRoot}src/UI/Components/Refine/Refine.js?v=refinewindow20261119`,

			'UI/Components/AutoLoot/AutoLoot.js': `${projectRoot}src/UI/Components/AutoLoot/AutoLoot.js?v=combat2`,

			'DB/Monsters/MonsterTable.js': `${projectRoot}src/DB/Monsters/MonsterTable.js?v=graywolf1`,

			'DB/Monsters/MonsterNameTable.js': `${projectRoot}src/DB/Monsters/MonsterNameTable.js?v=graywolf1`,

			'UI/Components/MiniMap/MiniMap.js': `${projectRoot}src/UI/Components/MiniMap/MiniMap.js?v=desktophud20261118`,

			'UI/Components/ChatBox/ChatBox.js': `${projectRoot}src/UI/Components/ChatBox/ChatBox.js?v=mailcards20261119`,

			'UI/Components/AutoCombat/AutoCombat.js': `${projectRoot}src/UI/Components/AutoCombat/AutoCombat.js?v=windows20261126`,

			'UI/Components/StatusIcons/StatusIcons.js': `${projectRoot}src/UI/Components/StatusIcons/StatusIcons.js?v=desktopbuffs20261118`,

			'UI/Components/Inventory/Inventory.js': `${projectRoot}src/UI/Components/Inventory/Inventory.js?v=inventory-dock-20261202`,
			'UI/Components/SkillList/SkillList.js': `${projectRoot}src/UI/Components/SkillList/SkillList.js?v=skill-dock-20261202`,
			'UI/Components/Guild/Guild.js': `${projectRoot}src/UI/Components/Guild/Guild.js?v=guild-layout-20261203`,
			'UI/Components/Quest/Quest.js': `${projectRoot}src/UI/Components/Quest/Quest.js?v=quest-layout-20261203`,
			'UI/Components/ItemIdentifySelection/ItemIdentifySelection.js': `${projectRoot}src/UI/Components/ItemIdentifySelection/ItemIdentifySelection.js?v=mailpicker20261126`,
			'UI/Components/Escape/Escape.js': `${projectRoot}src/UI/Components/Escape/Escape.js?v=options-party-20261203`,
			'UI/Components/PartyFriends/PartyFriends.js': `${projectRoot}src/UI/Components/PartyFriends/PartyFriends.js?v=options-party-20261203`,
			'UI/Components/ShortCuts/ShortCuts.js': `${projectRoot}src/UI/Components/ShortCuts/ShortCuts.js?v=options-party-20261203`,
			'UI/GUIComponent.js': `${projectRoot}src/UI/GUIComponent.js?v=windows20261126`,
			'UI/Scrollbar.js': `${projectRoot}src/UI/Scrollbar.js?v=store-scroll-20261202`,
			'UI/Components/ItemInfo/ItemInfo.js': `${projectRoot}src/UI/Components/ItemInfo/ItemInfo.js?v=equipment-20261201`,
			'Engine/MapEngine/Item.js': `${projectRoot}src/Engine/MapEngine/Item.js?v=equipment-20261201`,
			'UI/Components/Equipment/Equipment.js': `${projectRoot}src/UI/Components/Equipment/Equipment.js?v=equipments-columns-20261201`,
			'UI/Components/WinStats/WinStats.js': `${projectRoot}src/UI/Components/WinStats/WinStats.js?v=equipment-20261201`,
			[`${projectRoot}src/UI/Components/WinStats/WinStats.js`]: `${projectRoot}src/UI/Components/WinStats/WinStats.js?v=equipment-20261201`,

			'UI/Components/NpcStore/NpcStore.js': `${projectRoot}src/UI/Components/NpcStore/NpcStore.js?v=store-scroll-20261202`,

			'Controls/EntityControl.js': `${projectRoot}src/Controls/EntityControl.js?v=attackcadence20261119`,

			'Engine/MapEngine.js': `${projectRoot}src/Engine/MapEngine.js?v=windows20261126`,

			'UI/Components/BasicInfo/BasicInfo.js': `${projectRoot}src/UI/Components/BasicInfo/BasicInfo.js?v=options-party-20261203`,

			'UI/Components/MobileUI/MobileUI.js': `${projectRoot}src/UI/Components/MobileUI/MobileUI.js?v=attackcadence20261119`,

			'Renderer/MapRenderer.js': `${projectRoot}src/Renderer/MapRenderer.js?v=attendance4`,

			'UI/Background.js': `${projectRoot}src/UI/Background.js?v=attendance4`,
	});
	// The live asset service also rewrites bare imports to absolute URLs.
	for (const target of Object.values(imports)) {
		if (target.endsWith('?v=guild-layout-20261203') || target.endsWith('?v=options-party-20261203') || target.endsWith('?v=quest-layout-20261203') || target.endsWith('?v=store-scroll-20261202') || target.endsWith('?v=skill-dock-20261202') || target.endsWith('?v=store-sell-20261202') || target.endsWith('?v=skill-tree-20261202') || target.endsWith('?v=store-layout-20261202b') || target.endsWith('?v=inventory-dock-20261202') || target.endsWith('?v=inventory-layout-20261201') || target.endsWith('?v=equipments-columns-20261201') || target.endsWith('?v=equipment-20261201') || target.endsWith('?v=windows20261126') || target.endsWith('?v=pickerlayout20261126') || target.endsWith('?v=mailpicker20261126') || target.endsWith('?v=settingspanel20261126')) {
			imports[target.split('?')[0]] = target;
		}
	}
	// Refresh edited modules and raw imports, including URLs still used by previously cached importers.
	const clientRelease = {
  "src/Renderer/Entity/BaryonChakra.js": ["v=baryon-ranger-20261212", ["v=baryon-cloak-20261212", ]],
  "src/DB/Items/RobeTable.js": ["v=baryon-cloak-20261212", ["v=hokage-hat-fix-20261211"]],
  "src/Renderer/Entity/Entity.js": ["v=baryon-cloak-20261212", ["v=outfit-wings-20261212", "v=bankai-lightning-v2-20261212", "v=bankai-lightning-20261211"]],
  "src/Renderer/Entity/EntityView.js": ["v=baryon-pants-v3-20261212", ["v=baryon-mode-v2-20261212", "v=baryon-ranger-20261212", "v=baryon-cloak-20261212", "v=outfit-wings-20261212", "v=bankai-lightning-v2-20261212", "v=bankai-lightning-20261211", "v=hokage-hat-fix-20261211", "v=bankai-plain-black-20261211", "v=bankai-fitted-ranger-20261211"]],
  "src/Renderer/Entity/EntityAttachments.js": ["v=outfit-wings-20261212", ["v=bankai-lightning-v2-20261212", "v=bankai-lightning-20261211"]],
  "src/Renderer/Entity/BankaiLightning.js": ["v=outfit-wings-20261212", ["v=bankai-lightning-v2-20261212", "v=bankai-lightning-20261211"]],

  "src/DB/Items/HatTable.js": ["v=six-hats-20261212", ["v=hokage-hat-fix-20261211", "v=hokage-hat-20261211", "v=broly-hair-20261210"]],
  "src/DB/Items/ItemTable.js": ["v=baryon-ranger-20261212", ["v=baryon-cloak-20261212", "v=six-hats-20261212", "v=hokage-hat-fix-20261211", "v=hokage-hat-20261211", "v=bankai-plain-black-20261211", "v=bankai-fitted-ranger-20261211", "v=bankai-proportions-v2-20261211", "v=bankai-alljobs-20261211", "v=bankai-spr-v4-20261211", "v=broly-hair-20261210"]],
  "src/DB/Items/ItemDatabase.js": ["v=hokage-hat-fix-20261211", []],
  "src/DB/Jobs/ActorResourcePaths.js": ["v=hokage-hat-fix-20261211", []],
  "src/DB/DBServices.js": [
    "v=navigation-move-monsters-20261206",
    []
  ],
  "src/DB/Map/NavigationSystem.js": [
    "v=navigation-move-monsters-20261206",
    []
  ],
  "src/Engine/MapEngine/Rodex.js": [
    "v=mail-zeny-20261204",
    [
      "v=notices6"
    ]
  ],
  "src/UI/Background.js": [
    "v=ui-refresh-20261204",
    [
      "v=attendance4"
    ]
  ],
  "src/UI/Components/AutoCombat/AutoCombat.css": [
    "raw&v=ui-refresh-20261204",
    [
      "raw",
      "raw&v=windows20261126"
    ]
  ],
  "src/UI/Components/AutoCombat/AutoCombat.html": [
    "raw&v=ui-refresh-20261204",
    [
      "raw",
      "raw&v=start-label"
    ]
  ],
  "src/UI/Components/AutoCombat/AutoCombat.js": [
    "v=ui-refresh-20261204",
    [
      "v=windows20261126"
    ]
  ],
  "src/UI/Components/AutoLoot/AutoLoot.css": [
    "raw&v=ui-refresh-20261204",
    [
      "raw&v=classic2"
    ]
  ],
  "src/UI/Components/AutoLoot/AutoLoot.html": [
    "raw&v=ui-refresh-20261204",
    [
      "raw&v=classic2"
    ]
  ],
  "src/UI/Components/AutoLoot/AutoLoot.js": [
    "v=ui-refresh-20261204",
    [
      "v=combat2"
    ]
  ],
  "src/UI/Components/CharacterProfile.css": [
    "raw&v=ui-refresh-20261204",
    [
      "raw&v=equipment-20261201"
    ]
  ],
  "src/UI/Components/CharacterProfile.js": [
    "v=ui-refresh-20261204",
    [
      "v=equipment-20261201"
    ]
  ],
  "src/UI/Components/ChatBox/ChatBox.css": [
    "raw&v=open-chat-layout-20261205",
    [
      "raw&v=mailcards20261119",
      "raw&v=chatmodern1"
    ]
  ],
  "src/UI/Components/ChatBox/ChatBox.html": [
    "raw&v=open-chat-layout-20261205",
    [
      "raw&v=chatbattleclean20261118",
      "raw&v=chatmodern1"
    ]
  ],
  "src/UI/Components/ChatBox/ChatBox.js": [
    "v=open-chat-layout-20261205",
    [
      "v=mailcards20261119"
    ]
  ],
  "src/UI/Components/ChatBox/MobileChatLayout.css": [
    "raw&v=open-chat-layout-20261205",
    [
      "raw&v=mobilezoom20261119"
    ]
  ],
  "src/UI/Components/ContextMenu/ContextMenu.css": [
    "raw&v=ui-refresh-20261204",
    [
      "raw"
    ]
  ],
  "src/UI/Components/Equipment/EquipmentPanel.css": [
    "raw&v=ui-refresh-20261204",
    [
      "raw&v=equipments-columns-20261201"
    ]
  ],
  "src/UI/Components/Escape/Escape.css": [
    "raw&v=ui-refresh-20261204",
    [
      "raw&v=options-party-20261203"
    ]
  ],
  "src/UI/Components/Guild/Guild.css": [
    "raw&v=guild-emblem-help-20261205",
    [
      "raw&v=guild-layout-20261203",
      "raw&v=ui-refresh-20261204"
    ]
  ],
  "src/UI/Components/Guild/Guild.html": [
    "raw&v=guild-emblem-help-20261205",
    [
      "raw&v=guild-layout-20261203"
    ]
  ],
  "src/UI/Components/Guild/Guild.js": [
    "v=guild-emblem-help-20261205",
    [
      "v=guild-layout-20261203"
    ]
  ],
  "src/UI/Components/Inventory/InventoryV3/InventoryV3.css": [
    "raw&v=ui-refresh-20261204",
    [
      "raw&v=inventory-dock-20261202"
    ]
  ],
  "src/UI/Components/Mail/Mail.css": [
    "raw&v=ui-refresh-20261204",
    [
      "raw"
    ]
  ],
  "src/UI/Components/Mail/Mail.html": [
    "raw&v=ui-refresh-20261204",
    [
      "raw"
    ]
  ],
  "src/UI/Components/Mail/Mail.js": [
    "v=mail-quantity-20261204",
    [
      "v=ui-refresh-20261204"
    ]
  ],
  "src/UI/Components/Navigation/Navigation.css": [
    "raw&v=navigation-route-guide-20261206",
    [
      "raw",
      "raw&v=ui-refresh-20261204",
      "raw&v=navigation-move-monsters-20261206"
    ]
  ],
  "src/UI/Components/Navigation/Navigation.html": [
    "raw&v=navigation-route-guide-20261206",
    [
      "raw",
      "raw&v=ui-refresh-20261204",
      "raw&v=navigation-move-monsters-20261206"
    ]
  ],
  "src/UI/Components/Navigation/Navigation.js": [
    "v=navigation-route-guide-20261206",
    [
      "v=ui-refresh-20261204",
      "v=navigation-move-monsters-20261206"
    ]
  ],
  "src/UI/Components/NpcStore/ShopBuy.css": [
    "raw&v=ui-refresh-20261204",
    [
      "raw&v=store-scroll-20261202"
    ]
  ],
  "src/UI/Components/PartyFriends/PartyFriendsCommon.js": [
    "v=ui-refresh-20261204",
    [
      "v=options-party-20261203"
    ]
  ],
  "src/UI/Components/PartyFriends/PartyHelper/PartyHelper.css": [
    "raw&v=ui-refresh-20261204",
    [
      "raw"
    ]
  ],
  "src/UI/Components/PartyFriends/PartyHelper/PartyHelper.html": [
    "raw&v=ui-refresh-20261204",
    [
      "raw"
    ]
  ],
  "src/UI/Components/PartyFriends/PartyHelper/PartyHelper.js": [
    "v=ui-refresh-20261204",
    [
      "v=options-party-20261203"
    ]
  ],
  "src/UI/Components/PartyFriends/PartyMemberExternal/PartyMemberExternal.js": [
    "v=ui-refresh-20261204",
    []
  ],
  "src/UI/Components/PartyFriends/PartyPanel.css": [
    "raw&v=ui-refresh-20261204",
    [
      "raw&v=options-party-20261203"
    ]
  ],
  "src/UI/Components/PrivateAirship/PrivateAirship.css": [
    "raw&v=ui-refresh-20261204",
    [
      "raw"
    ]
  ],
  "src/UI/Components/PrivateAirship/PrivateAirship.html": [
    "raw&v=ui-refresh-20261204",
    [
      "raw"
    ]
  ],
  "src/UI/Components/PrivateAirship/PrivateAirship.js": [
    "v=ui-refresh-20261204",
    []
  ],
  "src/UI/Components/Quest/QuestPanel.css": [
    "raw&v=ui-refresh-20261204",
    [
      "raw&v=quest-layout-20261203"
    ]
  ],
  "src/UI/Components/Rodex/MailAttachmentQuantity.css": [
    "raw&v=mail-quantity-20261204",
    []
  ],
  "src/UI/Components/Rodex/MailAttachmentQuantity.html": [
    "raw&v=mail-quantity-20261204",
    []
  ],
  "src/UI/Components/Rodex/MailAttachmentQuantity.js": [
    "v=mail-quantity-20261204",
    []
  ],
  "src/UI/Components/Rodex/MailWindow.css": [
    "raw&v=ui-refresh-20261204",
    [
      "raw"
    ]
  ],
  "src/UI/Components/Rodex/ReadRodex.css": [
    "raw&v=ui-refresh-20261204",
    [
      "raw",
      "raw&v=mailpicker20261126"
    ]
  ],
  "src/UI/Components/Rodex/ReadRodex.html": [
    "raw&v=ui-refresh-20261204",
    [
      "raw",
      "raw&v=mailpicker20261126"
    ]
  ],
  "src/UI/Components/Rodex/ReadRodex.js": [
    "v=ui-refresh-20261204",
    [
      "v=mailpicker20261126"
    ]
  ],
  "src/UI/Components/Rodex/Rodex.css": [
    "raw&v=ui-refresh-20261204",
    [
      "raw",
      "raw&v=equipment-mail"
    ]
  ],
  "src/UI/Components/Rodex/Rodex.html": [
    "raw&v=ui-refresh-20261204",
    [
      "raw",
      "raw&v=equipment-mail"
    ]
  ],
  "src/UI/Components/Rodex/Rodex.js": [
    "v=ui-refresh-20261204",
    [
      "v=mailscroll20261123"
    ]
  ],
  "src/UI/Components/Rodex/WriteRodex.css": [
    "raw&v=ui-refresh-20261204",
    [
      "raw",
      "raw&v=popup-headings"
    ]
  ],
  "src/UI/Components/Rodex/WriteRodex.html": [
    "raw&v=mail-zeny-20261204",
    [
      "raw",
      "raw&v=popup-headings",
      "raw&v=ui-refresh-20261204"
    ]
  ],
  "src/UI/Components/Rodex/WriteRodex.js": [
    "v=mail-zeny-20261204",
    [
      "v=ui-refresh-20261204",
      "v=mail-quantity-20261204"
    ]
  ],
  "src/UI/Components/SkillList/PlayerSkillList.css": [
    "raw&v=ui-refresh-20261204",
    [
      "raw&v=skill-dock-20261202"
    ]
  ],
  "src/UI/Components/WhisperBox/WhisperBox.css": [
    "raw&v=ui-refresh-20261204",
    [
      "raw"
    ]
  ],
  "src/UI/Components/WhisperBox/WhisperBox.html": [
    "raw&v=ui-refresh-20261204",
    [
      "raw"
    ]
  ],
  "src/UI/Components/WhisperBox/WhisperBox.js": [
    "v=ui-refresh-20261204",
    []
  ],
  "src/UI/Components/WinStats/CharacterStatus.css": [
    "raw&v=ui-refresh-20261204",
    [
      "raw&v=equipment-20261201"
    ]
  ],
  "src/UI/Components/WorldMap/WorldMap.css": [
    "raw&v=navigation-move-monsters-20261206",
    [
      "raw",
      "raw&v=ui-refresh-20261204",
      "raw&v=world-map-overview-20261205"
    ]
  ],
  "src/UI/Components/WorldMap/WorldMap.html": [
    "raw&v=world-map-overview-20261205",
    [
      "raw",
      "raw&v=ui-refresh-20261204"
    ]
  ],
  "src/UI/Components/WorldMap/WorldMap.js": [
    "v=world-map-overview-20261205",
    [
      "v=ui-refresh-20261204"
    ]
  ],
  "src/UI/Components/WorldMap/WorldMapMonsterTooltip.js": [
    "v=navigation-move-monsters-20261206",
    []
  ],
  "src/UI/PopupHeading.css": [
    "raw&v=ui-refresh-20261204",
    [
      "raw&v=windows20261126"
    ]
  ]
};
	for (const [path, [query, previousQueries]] of Object.entries(clientRelease)) {
		const raw = query.startsWith('raw&');
		const url = projectRoot + path;
		const target = url + '?' + query;
		const specifier = path.slice(4) + (raw ? '?raw' : '');
		const absoluteSpecifier = url + (raw ? '?raw' : '');
		imports[specifier] = target;
		imports[absoluteSpecifier] = target;
		for (const previousQuery of previousQueries) {
			imports[url + '?' + previousQuery] = target;
			imports[path.slice(4) + '?' + previousQuery] = target;
		}
	}
	const s = document.createElement('script');
	s.type = 'importmap';
	s.textContent = JSON.stringify({ imports: imports });
	script.after(s);
})();
