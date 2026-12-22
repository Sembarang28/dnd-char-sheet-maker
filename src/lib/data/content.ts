// Lightweight original dataset: option names and mechanical metadata only.
// No book text. See the /about page for licensing notes.
import type {
	AbilityKey,
	AbilityScores,
	Background,
	ClassDef,
	Skill,
	Source,
	Species,
	Subclass
} from '../types';

export const SOURCES: Source[] = [
	{
		id: 'phb2024',
		name: "Player's Handbook (2024)",
		ruleset: '2024',
		version: 'meta-1',
		license: 'Names & mechanical metadata only; no book text'
	},
	{
		id: 'xge',
		name: "Xanathar's Guide to Everything",
		ruleset: '2014',
		version: 'book-1',
		license: 'Names, levels, and short summaries; no book text'
	},
	{
		id: 'tce',
		name: "Tasha's Cauldron of Everything",
		ruleset: '2014',
		version: 'book-1',
		license: 'Names, levels, and short summaries; no book text'
	}
];

export const ABILITIES: { key: AbilityKey; name: string }[] = [
	{ key: 'str', name: 'Strength' },
	{ key: 'dex', name: 'Dexterity' },
	{ key: 'con', name: 'Constitution' },
	{ key: 'int', name: 'Intelligence' },
	{ key: 'wis', name: 'Wisdom' },
	{ key: 'cha', name: 'Charisma' }
];

export const SKILLS: Skill[] = [
	['acrobatics', 'Acrobatics', 'dex'],
	['animal-handling', 'Animal Handling', 'wis'],
	['arcana', 'Arcana', 'int'],
	['athletics', 'Athletics', 'str'],
	['deception', 'Deception', 'cha'],
	['history', 'History', 'int'],
	['insight', 'Insight', 'wis'],
	['intimidation', 'Intimidation', 'cha'],
	['investigation', 'Investigation', 'int'],
	['medicine', 'Medicine', 'wis'],
	['nature', 'Nature', 'int'],
	['perception', 'Perception', 'wis'],
	['performance', 'Performance', 'cha'],
	['persuasion', 'Persuasion', 'cha'],
	['religion', 'Religion', 'int'],
	['sleight-of-hand', 'Sleight of Hand', 'dex'],
	['stealth', 'Stealth', 'dex'],
	['survival', 'Survival', 'wis']
].map(([id, name, ability]) => ({ id, name, ability: ability as AbilityKey }));

const sp = (id: string, name: string, speed = 30, summary = ''): Species => ({
	id,
	name,
	sourceId: 'phb2024',
	size: 'Medium',
	speed,
	summary
});

export const SPECIES: Species[] = [
	sp('aasimar', 'Aasimar'),
	sp('dragonborn', 'Dragonborn'),
	sp('dwarf', 'Dwarf'),
	sp('elf', 'Elf'),
	sp('gnome', 'Gnome'),
	sp('goliath', 'Goliath', 35),
	sp('halfling', 'Halfling'),
	sp('human', 'Human'),
	sp('orc', 'Orc'),
	sp('tiefling', 'Tiefling')
].map((s) => (['gnome', 'halfling'].includes(s.id) ? { ...s, size: 'Small' } : s));

const bg = (
	id: string,
	name: string,
	abilities: [AbilityKey, AbilityKey, AbilityKey],
	skills: [string, string],
	feat: string
): Background => ({ id, name, sourceId: 'phb2024', abilities, skills, feat });

export const BACKGROUNDS: Background[] = [
	bg(
		'acolyte',
		'Acolyte',
		['int', 'wis', 'cha'],
		['insight', 'religion'],
		'Magic Initiate (Cleric)'
	),
	bg('artisan', 'Artisan', ['str', 'dex', 'int'], ['investigation', 'persuasion'], 'Crafter'),
	bg('charlatan', 'Charlatan', ['dex', 'con', 'cha'], ['deception', 'sleight-of-hand'], 'Skilled'),
	bg('criminal', 'Criminal', ['dex', 'con', 'int'], ['sleight-of-hand', 'stealth'], 'Alert'),
	bg(
		'entertainer',
		'Entertainer',
		['str', 'dex', 'cha'],
		['acrobatics', 'performance'],
		'Musician'
	),
	bg('farmer', 'Farmer', ['str', 'con', 'wis'], ['animal-handling', 'nature'], 'Tough'),
	bg('guard', 'Guard', ['str', 'int', 'wis'], ['athletics', 'perception'], 'Alert'),
	bg('guide', 'Guide', ['dex', 'con', 'wis'], ['stealth', 'survival'], 'Magic Initiate (Druid)'),
	bg('hermit', 'Hermit', ['con', 'wis', 'cha'], ['medicine', 'religion'], 'Healer'),
	bg('merchant', 'Merchant', ['con', 'int', 'cha'], ['animal-handling', 'persuasion'], 'Lucky'),
	bg('noble', 'Noble', ['str', 'int', 'cha'], ['history', 'persuasion'], 'Skilled'),
	bg('sage', 'Sage', ['con', 'int', 'wis'], ['arcana', 'history'], 'Magic Initiate (Wizard)'),
	bg('sailor', 'Sailor', ['str', 'dex', 'wis'], ['acrobatics', 'perception'], 'Tavern Brawler'),
	bg('scribe', 'Scribe', ['dex', 'int', 'wis'], ['investigation', 'perception'], 'Skilled'),
	bg('soldier', 'Soldier', ['str', 'dex', 'con'], ['athletics', 'intimidation'], 'Savage Attacker'),
	bg('wayfarer', 'Wayfarer', ['dex', 'wis', 'cha'], ['insight', 'stealth'], 'Lucky')
];

const cls = (
	id: string,
	name: string,
	hitDie: number,
	saves: [AbilityKey, AbilityKey],
	skillChoices: number,
	skillOptions: string[] | 'any',
	caster: ClassDef['caster'] = 'none',
	spellAbility?: AbilityKey
): ClassDef => ({
	id,
	name,
	sourceId: 'phb2024',
	hitDie,
	saves,
	skillChoices,
	skillOptions,
	caster,
	spellAbility
});

export const CLASSES: ClassDef[] = [
	cls('barbarian', 'Barbarian', 12, ['str', 'con'], 2, [
		'animal-handling',
		'athletics',
		'intimidation',
		'nature',
		'perception',
		'survival'
	]),
	cls('bard', 'Bard', 8, ['dex', 'cha'], 3, 'any', 'full', 'cha'),
	cls(
		'cleric',
		'Cleric',
		8,
		['wis', 'cha'],
		2,
		['history', 'insight', 'medicine', 'persuasion', 'religion'],
		'full',
		'wis'
	),
	cls(
		'druid',
		'Druid',
		8,
		['int', 'wis'],
		2,
		[
			'arcana',
			'animal-handling',
			'insight',
			'medicine',
			'nature',
			'perception',
			'religion',
			'survival'
		],
		'full',
		'wis'
	),
	cls('fighter', 'Fighter', 10, ['str', 'con'], 2, [
		'acrobatics',
		'animal-handling',
		'athletics',
		'history',
		'insight',
		'intimidation',
		'persuasion',
		'perception',
		'survival'
	]),
	cls('monk', 'Monk', 8, ['str', 'dex'], 2, [
		'acrobatics',
		'athletics',
		'history',
		'insight',
		'religion',
		'stealth'
	]),
	cls(
		'paladin',
		'Paladin',
		10,
		['wis', 'cha'],
		2,
		['athletics', 'insight', 'intimidation', 'medicine', 'persuasion', 'religion'],
		'half',
		'cha'
	),
	cls(
		'ranger',
		'Ranger',
		10,
		['str', 'dex'],
		3,
		[
			'animal-handling',
			'athletics',
			'insight',
			'investigation',
			'nature',
			'perception',
			'stealth',
			'survival'
		],
		'half',
		'wis'
	),
	cls('rogue', 'Rogue', 8, ['dex', 'int'], 4, [
		'acrobatics',
		'athletics',
		'deception',
		'insight',
		'intimidation',
		'investigation',
		'perception',
		'persuasion',
		'sleight-of-hand',
		'stealth'
	]),
	cls(
		'sorcerer',
		'Sorcerer',
		6,
		['con', 'cha'],
		2,
		['arcana', 'deception', 'insight', 'intimidation', 'persuasion', 'religion'],
		'full',
		'cha'
	),
	cls(
		'warlock',
		'Warlock',
		8,
		['wis', 'cha'],
		2,
		['arcana', 'deception', 'history', 'intimidation', 'investigation', 'nature', 'religion'],
		'pact',
		'cha'
	),
	// Artificer (TCE): hit die, saves, and skill list are NOT in the supplied TCE file; entered from general knowledge.
	{
		id: 'artificer',
		name: 'Artificer',
		sourceId: 'tce',
		hitDie: 8,
		saves: ['con', 'int'],
		skillChoices: 2,
		skillOptions: [
			'arcana',
			'history',
			'investigation',
			'medicine',
			'nature',
			'perception',
			'sleight-of-hand'
		],
		caster: 'half',
		spellAbility: 'int'
	},
	cls(
		'wizard',
		'Wizard',
		6,
		['int', 'wis'],
		2,
		['arcana', 'history', 'insight', 'investigation', 'medicine', 'nature', 'religion'],
		'full',
		'int'
	)
];

const sc = (classId: string, sourceId: string, level: number, names: string[]): Subclass[] =>
	names.map((name) => ({
		id: `${sourceId}-${classId}-${name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
		name,
		classId,
		sourceId,
		level
	}));

const p = (classId: string, names: string[]) => sc(classId, 'phb2024', 3, names);

import extra from './db/subclasses-extra.json';

/** XGE and TCE subclasses come from the extracted book data (scripts/build-db.mjs). */
const EXTRA_SUBCLASSES: Subclass[] = (extra as { subclasses: Subclass[] }).subclasses;

export const SUBCLASSES: Subclass[] = [
	...p('barbarian', [
		'Path of the Berserker',
		'Path of the Wild Heart',
		'Path of the World Tree',
		'Path of the Zealot'
	]),
	...p('bard', ['College of Dance', 'College of Glamour', 'College of Lore', 'College of Valor']),
	...p('cleric', ['Life Domain', 'Light Domain', 'Trickery Domain', 'War Domain']),
	...p('druid', [
		'Circle of the Land',
		'Circle of the Moon',
		'Circle of the Sea',
		'Circle of the Stars'
	]),
	...p('fighter', ['Battle Master', 'Champion', 'Eldritch Knight', 'Psi Warrior']),
	...p('monk', [
		'Warrior of Mercy',
		'Warrior of Shadow',
		'Warrior of the Elements',
		'Warrior of the Open Hand'
	]),
	...p('paladin', [
		'Oath of Devotion',
		'Oath of Glory',
		'Oath of the Ancients',
		'Oath of Vengeance'
	]),
	...p('ranger', ['Beast Master', 'Fey Wanderer', 'Gloom Stalker', 'Hunter']),
	...p('rogue', ['Arcane Trickster', 'Assassin', 'Soulknife', 'Thief']),
	...p('sorcerer', [
		'Aberrant Sorcery',
		'Clockwork Sorcery',
		'Draconic Sorcery',
		'Wild Magic Sorcery'
	]),
	...p('warlock', ['Archfey Patron', 'Celestial Patron', 'Fiend Patron', 'Great Old One Patron']),
	...p('wizard', ['Abjurer', 'Diviner', 'Evoker', 'Illusionist']),
	...EXTRA_SUBCLASSES
];

export interface Armor {
	id: string;
	name: string;
	base: number;
	maxDex: number | null;
}

export const ARMORS: Armor[] = [
	{ id: 'none', name: 'No armor', base: 10, maxDex: null },
	{ id: 'padded', name: 'Padded', base: 11, maxDex: null },
	{ id: 'leather', name: 'Leather', base: 11, maxDex: null },
	{ id: 'studded', name: 'Studded Leather', base: 12, maxDex: null },
	{ id: 'hide', name: 'Hide', base: 12, maxDex: 2 },
	{ id: 'chain-shirt', name: 'Chain Shirt', base: 13, maxDex: 2 },
	{ id: 'scale', name: 'Scale Mail', base: 14, maxDex: 2 },
	{ id: 'breastplate', name: 'Breastplate', base: 14, maxDex: 2 },
	{ id: 'half-plate', name: 'Half Plate', base: 15, maxDex: 2 },
	{ id: 'ring', name: 'Ring Mail', base: 14, maxDex: 0 },
	{ id: 'chain-mail', name: 'Chain Mail', base: 16, maxDex: 0 },
	{ id: 'splint', name: 'Splint', base: 17, maxDex: 0 },
	{ id: 'plate', name: 'Plate', base: 18, maxDex: 0 }
];

export const STANDARD_ARRAY = [15, 14, 13, 12, 10, 8];
export const ALIGNMENTS = [
	'Lawful Good',
	'Neutral Good',
	'Chaotic Good',
	'Lawful Neutral',
	'True Neutral',
	'Chaotic Neutral',
	'Lawful Evil',
	'Neutral Evil',
	'Chaotic Evil',
	'Unaligned'
];

export const bySource = <T extends { sourceId: string }>(list: T[], active: string[]) =>
	list.filter((i) => active.includes(i.sourceId));
export const sourceName = (id: string) => SOURCES.find((s) => s.id === id)?.name ?? id;
export const findClass = (id: string) => CLASSES.find((c) => c.id === id);
export const findSpecies = (id: string) => SPECIES.find((c) => c.id === id);
export const findBackground = (id: string) => BACKGROUNDS.find((c) => c.id === id);
export const findSubclass = (id: string) => SUBCLASSES.find((c) => c.id === id);

// ---- Tables from the 2024 PHB, chapter 2 (Creating a Character) ----

/** "Standard Array by Class" — scores in str, dex, con, int, wis, cha order. */
export const STANDARD_ARRAY_BY_CLASS: Record<
	string,
	[number, number, number, number, number, number]
> = {
	barbarian: [15, 13, 14, 10, 12, 8],
	bard: [8, 14, 12, 13, 10, 15],
	cleric: [14, 8, 13, 10, 15, 12],
	druid: [8, 12, 14, 13, 15, 10],
	fighter: [15, 14, 13, 8, 10, 12],
	monk: [12, 15, 13, 10, 14, 8],
	paladin: [15, 10, 13, 8, 12, 14],
	ranger: [12, 15, 13, 8, 14, 10],
	rogue: [12, 15, 13, 14, 10, 8],
	sorcerer: [10, 13, 14, 8, 12, 15],
	warlock: [8, 14, 13, 12, 10, 15],
	wizard: [8, 12, 13, 15, 14, 10]
};

export const standardArrayFor = (classId: string): AbilityScores | null => {
	const a = STANDARD_ARRAY_BY_CLASS[classId];
	return a ? { str: a[0], dex: a[1], con: a[2], int: a[3], wis: a[4], cha: a[5] } : null;
};

/** "Character Advancement": XP needed per level (index 0 = level 1). */
export const XP_BY_LEVEL = [
	0, 300, 900, 2700, 6500, 14000, 23000, 34000, 48000, 64000, 85000, 100000, 120000, 140000, 165000,
	195000, 225000, 265000, 305000, 355000
];
export const xpForLevel = (level: number) => XP_BY_LEVEL[Math.min(20, Math.max(1, level)) - 1];

export const STANDARD_LANGUAGES = [
	'Common Sign Language',
	'Draconic',
	'Dwarvish',
	'Elvish',
	'Giant',
	'Gnomish',
	'Goblin',
	'Halfling',
	'Orc'
];
export const RARE_LANGUAGES = [
	'Abyssal',
	'Celestial',
	'Deep Speech',
	'Druidic',
	'Infernal',
	'Primordial',
	'Sylvan',
	"Thieves' Cant",
	'Undercommon'
];

/** "Starting Equipment at Higher Levels" (guide for the DM). */
export function higherLevelStart(level: number): { gold: string; magic: string } {
	if (level <= 1) return { gold: 'Normal starting equipment', magic: 'None' };
	if (level <= 4) return { gold: 'Normal starting equipment', magic: '1 Common' };
	if (level <= 10)
		return {
			gold: '500 GP + 1d10 × 25 GP + normal starting equipment',
			magic: '1 Common, 1 Uncommon'
		};
	if (level <= 16)
		return {
			gold: '5,000 GP + 1d10 × 250 GP + normal starting equipment',
			magic: '2 Common, 3 Uncommon, 1 Rare'
		};
	return {
		gold: '20,000 GP + 1d10 × 250 GP + normal starting equipment',
		magic: '2 Common, 4 Uncommon, 3 Rare, 1 Very Rare'
	};
}
