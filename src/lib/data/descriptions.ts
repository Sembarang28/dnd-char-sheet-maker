// Short original summaries (paraphrased roles/flavor, not book text).
export const SPECIES_DESC: Record<string, string> = {
	aasimar:
		'Touched by a celestial spark; a bearer of light and a natural healer with a divine glow.',
	dragonborn:
		'Draconic blood with an elemental breath and fierce clan pride; sturdy and charismatic.',
	dwarf:
		'Resilient mountain folk and master stone- and metalworkers, hard to knock down or poison.',
	elf: 'Graceful, long-lived beings with keen senses and a bloodline tied to the magic of the Feywild.',
	gnome: 'Small, clever, and endlessly curious; their cunning helps them resist magical trickery.',
	goliath:
		'Towering mountain-folk, strong and competitive, with the blood of giants in their veins.',
	halfling: 'Small, cheerful, and lucky; nimble at slipping away and nearly fearless.',
	human: 'The most versatile and adaptable folk; quick to pick up new skills and improvise.',
	orc: 'Warriors with remarkable endurance and bursts of adrenaline in the heat of battle.',
	tiefling: 'Heirs to a lower-planes bloodline; carry infernal magic and an unmistakable presence.'
};

export const BACKGROUND_DESC: Record<string, string> = {
	acolyte: 'You served in a temple and know ritual, prayer, and religious lore.',
	artisan: 'A skilled crafter who lives by their hands and is used to dealing with customers.',
	charlatan: 'A master of cons and false identities who knows how to make people believe anything.',
	criminal: 'You live on the wrong side of the law: a thief or smuggler trained to stay unseen.',
	entertainer: 'A stage performer who knows how to captivate a crowd and move nimbly in public.',
	farmer: 'Raised close to the land and animals; patient, hardy, and in tune with nature.',
	guard: 'You watched gates and posts; alert, disciplined, and trained to spot danger.',
	guide: 'A wilderness guide who leads others safely through the wild.',
	hermit: 'You withdrew from the world to reflect, and found secrets or healing in solitude.',
	merchant: 'A long-road trader who haggles well, reads people, and smells opportunity.',
	noble: 'Born to honor and privilege; used to leading and being respected.',
	sage: 'A scholar and researcher hungry for knowledge who knows where to find answers.',
	sailor: 'A veteran of ships and ports; steady on a rolling deck and unafraid of storms.',
	scribe: 'A meticulous writer and archivist with an eye for detail and a nose for documents.',
	soldier:
		'Trained on the battlefield; you know command, tactics, and the grind of the front line.',
	wayfarer: 'A drifter raised on the road; quick to read a situation and to survive.'
};

export const CLASS_DESC: Record<string, string> = {
	artificer:
		'Masters of invention who channel spells through tools and imbue mundane objects with magical infusions. Role: support, utility, and versatile damage.',
	barbarian:
		'A fierce warrior who fights in a Rage, shrugging off heavy blows and smashing foes with raw power. Role: frontliner / damage.',
	bard: 'A charismatic artist who weaves magic through music and words; supports allies, controls the scene, and masters many skills. Role: support / face.',
	cleric:
		'A conduit of divine will; a healer and protector with flexible divine magic. Role: healer / support, can also front-line.',
	druid:
		'A guardian of nature who calls on primal magic and shapeshifts into beasts. Role: control, support, and versatility.',
	fighter:
		'A master of weapons and armor with many attacks and tactical options; easy to learn yet deep. Role: frontliner / damage.',
	monk: 'An agile unarmed fighter who channels inner energy (Focus) for rapid strikes and maneuvers. Role: mobile skirmisher.',
	paladin:
		'A sworn knight who pairs heavy armor with holy magic: divine smites and healing. Role: tank / burst damage.',
	ranger:
		'A hunter and explorer skilled in tracking, archery, and nature magic. Role: ranged damage, scout.',
	rogue:
		'A sneak and weakness-seeker with deadly precision strikes and many skills. Role: burst damage, skill specialist.',
	sorcerer:
		'A spellcaster born to magic; power flows from bloodline and is shaped with Metamagic. Role: damage / control.',
	warlock:
		'Bargains with a powerful entity for power; few slots, but they refresh on a short rest. Role: damage and utility.',
	wizard:
		'A scholar of magic with the broadest spellbook, learning spells through study. Role: control, damage, utility.'
};

export const SUBCLASS_DESC: Record<string, string> = {
	'Path of the Berserker': 'Pure fury becomes brutal extra strikes; relentless frenzy.',
	'Path of the Wild Heart': 'Animal spirits guide your rage and grant beastly abilities.',
	'Path of the World Tree': 'Channel the cosmic tree for vitality and to drag foes close.',
	'Path of the Zealot': 'Divine fury; strike with holy energy and refuse to fall.',
	'College of Dance':
		'Graceful movement becomes a weapon: agile, accurate, and in step with allies.',
	'College of Glamour': 'Feywild allure that enthralls and bends foes to your will.',
	'College of Lore': 'Wide knowledge; undercut enemy abilities and gain extra skills.',
	'College of Valor': 'A battle-poet who fights on the front line and inspires others.',
	'Life Domain': 'The premier healer; stronger healing magic and sturdier armor.',
	'Light Domain': 'Holy fire and light to burn foes and protect allies.',
	'Trickery Domain': 'Divine trickery: illusions, stealth, and confounding enemies.',
	'War Domain': 'A war priest who fights directly with divinely guided strikes.',
	'Circle of the Land': 'Bonus magic from your home terrain; slot recovery and land-themed spells.',
	'Circle of the Moon': 'Powerful combat Wild Shape; become a hardy fighting beast.',
	'Circle of the Sea': 'Power of the ocean: storms, waves, and watery protection.',
	'Circle of the Stars': 'Constellations grant a star form for healing, arrows, and guidance.',
	'Battle Master': 'A tactician using maneuvers and superiority dice to shape the field.',
	Champion: 'Simple and consistent; crit more often and improved athleticism.',
	'Eldritch Knight': 'A warrior who weaves arcane magic into battle.',
	'Psi Warrior': 'Uses psionic energy to boost strikes and withstand blows.',
	'Warrior of Mercy': 'A monk of healing and harm; hands that mend or wound.',
	'Warrior of Shadow': 'Uses shadow to sneak, teleport, and blind foes.',
	'Warrior of the Elements': 'Channels elemental energy into strikes and mobility.',
	'Warrior of the Open Hand': 'A master of unarmed arts; topple, push, and disrupt foes.',
	'Oath of Devotion': 'The classic knightly oath: honesty, protection, and holy light.',
	'Oath of Glory': 'Pursue heroism; athleticism, speed, and inspiring allies.',
	'Oath of the Ancients': 'Guard light and life; resilience against magic.',
	'Oath of Vengeance': 'Hunt wrongdoers without mercy; focus on a single target.',
	'Beast Master': 'Partner with an animal companion that fights beside you.',
	'Fey Wanderer': 'Fey magic grants charm and psychic strikes.',
	'Gloom Stalker': 'A hunter of the dark; excels at opening strikes and seeing in darkness.',
	Hunter: 'A specialist at bringing down prey; flexible against one foe or many.',
	'Arcane Trickster': 'A thief who weaves illusion and trickery magic into their work.',
	Assassin: 'A silent killer; devastating on surprise attacks.',
	Soulknife: 'Forms psionic blades and communicates through thought.',
	Thief: 'The classic burglar; climbs fast, uses items well, and acts extra.',
	'Aberrant Sorcery': 'Psionic magic from strange forces; telepathy and mind-twisting spells.',
	'Clockwork Sorcery': 'Cosmic order; negates extreme luck and offers protection.',
	'Draconic Sorcery': 'Dragon blood: physical resilience, wings, and draconic elements.',
	'Wild Magic Sorcery': 'Chaotic, unpredictable magic; sometimes spectacular, sometimes dangerous.',
	'Archfey Patron': 'A pact with a fey being: charm, teleportation, and illusion.',
	'Celestial Patron': 'A pact of light: healing and radiant attacks.',
	'Fiend Patron': 'An infernal pact: fire power and remarkable resilience.',
	'Great Old One Patron': 'A pact with a cosmic entity: telepathy and mind control.',
	Abjurer: 'A master of protection; arcane wards and spell-turning.',
	Diviner: 'A seer; manipulate dice results and glimpse the future.',
	Evoker: 'A master of elemental blasts; shape areas to spare allies.',
	Illusionist: 'A master of illusions that look and feel real.',
	// XGE
	'Path of the Ancestral Guardian': 'Ancestral spirits protect allies and hinder foes.',
	'Path of the Storm Herald': 'Your rage radiates a storm aura: desert, sea, or tundra.',
	'Path of the Zealot (XGE)': 'XGE version of divine fury: holy retribution and revival.',
	'College of Glamour (XGE)': 'XGE version of fey allure with a mantle of enchantment.',
	'College of Swords': 'A blade bard; flourish weapons while fighting.',
	'College of Whispers': 'Whispers, secrets, and fear as weapons.',
	'Forge Domain': 'A holy smith: blessed armor and weapons.',
	'Grave Domain': 'Keeper of the line between life and death; mends the dying and destroys undead.',
	'Circle of Dreams': 'Fey dreams: gentle healing and protection.',
	'Circle of the Shepherd': 'Calls nature spirits to aid the flock.',
	'Arcane Archer': 'An archer who infuses arrows with magic.',
	Cavalier: 'A mounted protector who draws enemy attention.',
	Samurai: 'Steel resolve; a fighting spirit that does not waver.',
	'Way of the Drunken Master': 'Staggering movement that is hard to predict and nimble.',
	'Way of the Kensei': 'Swordsmanship and chosen weapons as an extension of the body.',
	'Way of the Sun Soul': 'Emits radiant energy from the body.',
	'Oath of Conquest': 'Dominate through fear and absolute victory.',
	'Oath of Redemption': 'Favors peace and avoids violence where possible.',
	'Gloom Stalker (XGE)': 'XGE version of the dark hunter.',
	'Horizon Walker': 'Guardian of planar borders; slips between planes swiftly.',
	'Monster Slayer': 'A hunter of evil creatures with gear tailored against monsters.',
	Inquisitive: 'A detective who reads body language and uncovers lies.',
	Mastermind: 'A strategic schemer who helps allies from behind the scenes.',
	Scout: 'A nimble explorer with mobility and wilderness skills.',
	Swashbuckler: 'A flamboyant duelist; excels one-on-one with style.',
	'Divine Soul': 'Divine blood grants access to cleric magic and celestial affinity.',
	'Shadow Magic': 'Shadow magic; a shadow hound and resistance to death.',
	'Storm Sorcery': 'Storm magic granting flight speed and lightning.',
	'The Celestial': 'XGE version of the light pact; healing and radiant attacks.',
	'The Hexblade': 'A pact with a cursed weapon; fight with a magic blade.',
	'War Magic': 'A war mage who blends offense and defense.'
};

export const SPELL_FALLBACK = 'No summary available for this entry.';
