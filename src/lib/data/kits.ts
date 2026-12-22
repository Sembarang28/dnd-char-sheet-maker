import type { AbilityKey } from '../types';

export interface Kit {
	priority: AbilityKey[];
	armorId: string;
	shield: boolean;
	armorProf: string;
	weaponProf: string;
	toolProf?: string;
	attacks: [string, AbilityKey, string, string][]; // nama, ability, dice, tipe damage
	gear: [string, number, number][]; // nama, qty, berat
	cantrips?: string[];
	spells?: string[];
	cantripCount?: number;
}

export const KITS: Record<string, Kit> = {
	barbarian: {
		priority: ['str', 'con', 'dex', 'wis', 'cha', 'int'],
		armorId: 'none',
		shield: false,
		armorProf: 'Light, Medium, Shields',
		weaponProf: 'Simple, Martial',
		attacks: [
			['Greataxe', 'str', '1d12', 'slashing'],
			['Handaxe', 'str', '1d6', 'slashing']
		],
		gear: [
			['Greataxe', 1, 7],
			['Handaxe', 4, 2],
			['Explorer’s Pack', 1, 59]
		]
	},
	bard: {
		priority: ['cha', 'dex', 'con', 'wis', 'int', 'str'],
		armorId: 'leather',
		shield: false,
		armorProf: 'Light',
		weaponProf: 'Simple',
		toolProf: 'Musical instrument (3)',
		attacks: [['Dagger', 'dex', '1d4', 'piercing']],
		gear: [
			['Leather Armor', 1, 10],
			['Dagger', 2, 1],
			['Musical instrument', 1, 2],
			['Entertainer’s Pack', 1, 38]
		],
		cantripCount: 2,
		cantrips: [
			'Vicious Mockery',
			'Minor Illusion',
			'Prestidigitation',
			'Mage Hand',
			'Dancing Lights'
		],
		spells: [
			'Healing Word',
			'Faerie Fire',
			'Charm Person',
			'Thunderwave',
			'Heroism',
			'Hold Person',
			'Invisibility',
			'Suggestion',
			'Hypnotic Pattern',
			'Dispel Magic',
			'Counterspell',
			'Greater Invisibility',
			'Dimension Door',
			'Polymorph',
			'Mass Cure Wounds',
			'Dominate Person',
			'Hold Monster',
			'Heal',
			'Teleport'
		]
	},
	cleric: {
		priority: ['wis', 'con', 'str', 'cha', 'dex', 'int'],
		armorId: 'chain-shirt',
		shield: true,
		armorProf: 'Light, Medium, Shields',
		weaponProf: 'Simple',
		attacks: [['Mace', 'str', '1d6', 'bludgeoning']],
		gear: [
			['Chain Shirt', 1, 20],
			['Shield', 1, 6],
			['Mace', 1, 4],
			['Holy Symbol', 1, 1],
			['Priest’s Pack', 1, 29]
		],
		cantripCount: 3,
		cantrips: ['Sacred Flame', 'Guidance', 'Thaumaturgy', 'Spare the Dying', 'Light'],
		spells: [
			'Bless',
			'Cure Wounds',
			'Guiding Bolt',
			'Healing Word',
			'Shield of Faith',
			'Command',
			'Spiritual Weapon',
			'Lesser Restoration',
			'Aid',
			'Spirit Guardians',
			'Revivify',
			'Dispel Magic',
			'Mass Healing Word',
			'Banishment',
			'Death Ward',
			'Guardian of Faith',
			'Greater Restoration',
			'Flame Strike',
			'Mass Cure Wounds',
			'Raise Dead',
			'Heal',
			'Harm',
			'Resurrection'
		]
	},
	druid: {
		priority: ['wis', 'con', 'dex', 'int', 'cha', 'str'],
		armorId: 'leather',
		shield: true,
		armorProf: 'Light, Shields',
		weaponProf: 'Simple',
		toolProf: 'Herbalism Kit',
		attacks: [
			['Quarterstaff', 'str', '1d6', 'bludgeoning'],
			['Sickle', 'str', '1d4', 'slashing']
		],
		gear: [
			['Leather Armor', 1, 10],
			['Shield', 1, 6],
			['Sickle', 1, 2],
			['Quarterstaff', 1, 4],
			['Druidic Focus', 1, 0],
			['Explorer’s Pack', 1, 59]
		],
		cantripCount: 2,
		cantrips: ['Druidcraft', 'Shillelagh', 'Produce Flame', 'Guidance', 'Thorn Whip'],
		spells: [
			'Entangle',
			'Goodberry',
			'Healing Word',
			'Faerie Fire',
			'Cure Wounds',
			'Moonbeam',
			'Pass without Trace',
			'Barkskin',
			'Spike Growth',
			'Call Lightning',
			'Conjure Animals',
			'Dispel Magic',
			'Plant Growth',
			'Polymorph',
			'Ice Storm',
			'Wall of Fire',
			'Conjure Woodland Beings',
			'Greater Restoration',
			'Wrath of Nature',
			'Heal'
		]
	},
	fighter: {
		priority: ['str', 'con', 'dex', 'wis', 'cha', 'int'],
		armorId: 'chain-mail',
		shield: false,
		armorProf: 'All armor, Shields',
		weaponProf: 'Simple, Martial',
		attacks: [
			['Greatsword', 'str', '2d6', 'slashing'],
			['Javelin', 'str', '1d6', 'piercing']
		],
		gear: [
			['Chain Mail', 1, 55],
			['Greatsword', 1, 6],
			['Flail', 1, 2],
			['Javelin', 8, 2],
			['Dungeoneer’s Pack', 1, 55]
		]
	},
	monk: {
		priority: ['dex', 'wis', 'con', 'str', 'int', 'cha'],
		armorId: 'none',
		shield: false,
		armorProf: 'None',
		weaponProf: 'Simple, Martial (Light)',
		attacks: [
			['Unarmed Strike', 'dex', '1d6', 'bludgeoning'],
			['Spear', 'dex', '1d6', 'piercing']
		],
		gear: [
			['Spear', 1, 3],
			['Dagger', 5, 1],
			['Explorer’s Pack', 1, 59]
		]
	},
	paladin: {
		priority: ['str', 'cha', 'con', 'wis', 'dex', 'int'],
		armorId: 'chain-mail',
		shield: true,
		armorProf: 'All armor, Shields',
		weaponProf: 'Simple, Martial',
		attacks: [
			['Longsword', 'str', '1d8', 'slashing'],
			['Javelin', 'str', '1d6', 'piercing']
		],
		gear: [
			['Chain Mail', 1, 55],
			['Shield', 1, 6],
			['Longsword', 1, 3],
			['Javelin', 6, 2],
			['Holy Symbol', 1, 1],
			['Priest’s Pack', 1, 29]
		],
		spells: [
			'Bless',
			'Cure Wounds',
			'Shield of Faith',
			'Divine Favor',
			'Command',
			'Searing Smite',
			'Aid',
			'Lesser Restoration',
			'Find Steed',
			'Revivify',
			'Dispel Magic',
			'Aura of Vitality',
			'Banishment',
			'Death Ward',
			'Aura of Life',
			'Raise Dead',
			'Circle of Power'
		]
	},
	ranger: {
		priority: ['dex', 'wis', 'con', 'str', 'int', 'cha'],
		armorId: 'studded',
		shield: false,
		armorProf: 'Light, Medium, Shields',
		weaponProf: 'Simple, Martial',
		attacks: [
			['Longbow', 'dex', '1d8', 'piercing'],
			['Shortsword', 'dex', '1d6', 'piercing'],
			['Scimitar', 'dex', '1d6', 'slashing']
		],
		gear: [
			['Studded Leather Armor', 1, 13],
			['Longbow', 1, 2],
			['Arrows', 20, 1],
			['Shortsword', 1, 2],
			['Scimitar', 1, 3],
			['Explorer’s Pack', 1, 59]
		],
		spells: [
			"Hunter's Mark",
			'Cure Wounds',
			'Goodberry',
			'Fog Cloud',
			'Pass without Trace',
			'Spike Growth',
			'Lesser Restoration',
			'Conjure Animals',
			'Lightning Arrow',
			'Freedom of Movement',
			'Conjure Woodland Beings',
			'Swift Quiver',
			'Conjure Volley'
		]
	},
	rogue: {
		priority: ['dex', 'int', 'con', 'cha', 'wis', 'str'],
		armorId: 'leather',
		shield: false,
		armorProf: 'Light',
		weaponProf: 'Simple, Martial (Finesse/Light)',
		toolProf: "Thieves' Tools",
		attacks: [
			['Shortsword', 'dex', '1d6', 'piercing'],
			['Dagger', 'dex', '1d4', 'piercing'],
			['Shortbow', 'dex', '1d6', 'piercing']
		],
		gear: [
			['Leather Armor', 1, 10],
			['Shortsword', 1, 2],
			['Dagger', 2, 1],
			['Shortbow', 1, 2],
			['Arrows', 20, 1],
			["Thieves' Tools", 1, 1],
			['Burglar’s Pack', 1, 44]
		]
	},
	sorcerer: {
		priority: ['cha', 'con', 'dex', 'wis', 'int', 'str'],
		armorId: 'none',
		shield: false,
		armorProf: 'None',
		weaponProf: 'Simple',
		attacks: [
			['Spear', 'str', '1d6', 'piercing'],
			['Dagger', 'dex', '1d4', 'piercing']
		],
		gear: [
			['Spear', 1, 3],
			['Dagger', 2, 1],
			['Arcane Focus', 1, 1],
			['Dungeoneer’s Pack', 1, 55]
		],
		cantripCount: 4,
		cantrips: [
			'Fire Bolt',
			'Minor Illusion',
			'Prestidigitation',
			'Ray of Frost',
			'Mage Hand',
			'Light'
		],
		spells: [
			'Shield',
			'Magic Missile',
			'Sleep',
			'Burning Hands',
			'Mage Armor',
			'Misty Step',
			'Scorching Ray',
			'Hold Person',
			'Fireball',
			'Counterspell',
			'Haste',
			'Fly',
			'Polymorph',
			'Greater Invisibility',
			'Dimension Door',
			'Cone of Cold',
			'Hold Monster',
			'Chain Lightning',
			'Disintegrate',
			'Meteor Swarm'
		]
	},
	warlock: {
		priority: ['cha', 'con', 'dex', 'wis', 'int', 'str'],
		armorId: 'leather',
		shield: false,
		armorProf: 'Light',
		weaponProf: 'Simple',
		attacks: [
			['Sickle', 'str', '1d4', 'slashing'],
			['Dagger', 'dex', '1d4', 'piercing']
		],
		gear: [
			['Leather Armor', 1, 10],
			['Sickle', 1, 2],
			['Dagger', 2, 1],
			['Arcane Focus', 1, 1],
			['Scholar’s Pack', 1, 22]
		],
		cantripCount: 2,
		cantrips: ['Eldritch Blast', 'Minor Illusion', 'Prestidigitation', 'Mage Hand'],
		spells: [
			'Hex',
			'Armor of Agathys',
			'Hellish Rebuke',
			'Misty Step',
			'Hold Person',
			'Darkness',
			'Counterspell',
			'Fear',
			'Hypnotic Pattern',
			'Banishment',
			'Dimension Door',
			'Hold Monster',
			'Contact Other Plane',
			'Finger of Death',
			'Power Word Stun',
			'True Polymorph'
		]
	},
	// Artificer (TCE) — kit entered from general knowledge; the supplied file has no equipment section.
	artificer: {
		priority: ['int', 'con', 'dex', 'wis', 'cha', 'str'],
		armorId: 'studded',
		shield: false,
		armorProf: 'Light, Medium, Shields',
		weaponProf: 'Simple',
		toolProf: "Thieves' Tools, Tinker's Tools",
		attacks: [['Light Crossbow', 'dex', '1d8', 'piercing']],
		gear: [
			['Studded Leather Armor', 1, 13],
			['Light Crossbow', 1, 5],
			['Bolts (20)', 1, 1.5],
			["Thieves' Tools", 1, 1],
			["Dungeoneer's Pack", 1, 55]
		]
	},
	wizard: {
		priority: ['int', 'con', 'dex', 'wis', 'cha', 'str'],
		armorId: 'none',
		shield: false,
		armorProf: 'None',
		weaponProf: 'Simple',
		attacks: [
			['Quarterstaff', 'str', '1d6', 'bludgeoning'],
			['Dagger', 'dex', '1d4', 'piercing']
		],
		gear: [
			['Dagger', 1, 1],
			['Quarterstaff', 1, 4],
			['Arcane Focus', 1, 1],
			['Spellbook', 1, 3],
			['Scholar’s Pack', 1, 22]
		],
		cantripCount: 3,
		cantrips: [
			'Fire Bolt',
			'Mage Hand',
			'Minor Illusion',
			'Prestidigitation',
			'Light',
			'Ray of Frost'
		],
		spells: [
			'Magic Missile',
			'Shield',
			'Mage Armor',
			'Detect Magic',
			'Sleep',
			'Find Familiar',
			'Identify',
			'Misty Step',
			'Scorching Ray',
			'Web',
			'Invisibility',
			'Fireball',
			'Counterspell',
			'Fly',
			'Haste',
			'Dispel Magic',
			'Polymorph',
			'Greater Invisibility',
			'Dimension Door',
			'Wall of Fire',
			'Cone of Cold',
			'Wall of Force',
			'Hold Monster',
			'Chain Lightning',
			'Disintegrate',
			'Teleport',
			'Wish'
		]
	}
};
