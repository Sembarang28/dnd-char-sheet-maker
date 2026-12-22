// Class progression tables, levels 1–20 (2024 PHB): feature names and mechanical numbers only.
// Written as a quick reference; verify against the source books.
import { spellSlots } from '../rules/engine';
import artificerDb from './db/artificer.json';

export interface Column {
	name: string;
	values: (string | number)[]; // 20 values
}
export interface Progression {
	features: string[][]; // features[level-1]
	columns: Column[];
	cantrips?: number[];
	prepared?: number[];
}

const lv = <T>(fn: (l: number) => T) => Array.from({ length: 20 }, (_, i) => fn(i + 1));
const steps = <T, U = T>(def: T, ...pairs: [number, U][]): (T | U)[] =>
	lv((l) => {
		let v: T | U = def;
		for (const [from, val] of pairs) if (l >= from) v = val;
		return v;
	});
const PREP_FULL = [4, 5, 6, 7, 9, 10, 11, 12, 14, 15, 16, 16, 17, 17, 18, 18, 19, 20, 21, 22];
const PREP_WIZ = [4, 5, 6, 7, 9, 10, 11, 12, 14, 15, 16, 16, 17, 18, 19, 21, 22, 23, 24, 25];
const PREP_HALF = [2, 3, 4, 5, 6, 6, 7, 7, 9, 9, 10, 10, 11, 11, 12, 12, 14, 14, 15, 15];
const PREP_SORC = [2, 4, 6, 7, 9, 10, 11, 12, 14, 15, 16, 16, 17, 17, 18, 18, 19, 20, 21, 22];
const PREP_LOCK = [2, 3, 4, 5, 6, 7, 8, 9, 10, 10, 11, 11, 12, 12, 13, 13, 14, 14, 15, 15];

/** Bangun daftar fitur: fitur spesifik per level + ASI, subclass, epic boon otomatis. */
function build(
	specific: Record<number, string[]>,
	opts: { asi?: number[]; subclass: number[] }
): string[][] {
	const asi = opts.asi ?? [4, 8, 12, 16];
	return lv((l) => {
		const f: string[] = [];
		if (l === 3) f.push('Subclass');
		else if (opts.subclass.includes(l)) f.push('Subclass Feature');
		for (const x of specific[l] ?? []) f.push(x);
		if (asi.includes(l)) f.push('Ability Score Improvement');
		if (l === 19) f.push('Epic Boon');
		return f;
	});
}

const cantripSteps = (a: number) => steps(a, [4, a + 1], [10, a + 2]);

export const PROGRESSION: Record<string, Progression> = {
	barbarian: {
		features: build(
			{
				1: ['Rage', 'Unarmored Defense', 'Weapon Mastery'],
				2: ['Danger Sense', 'Reckless Attack'],
				3: ['Primal Knowledge'],
				5: ['Extra Attack', 'Fast Movement'],
				7: ['Feral Instinct', 'Instinctive Pounce'],
				9: ['Brutal Strike'],
				11: ['Relentless Rage'],
				13: ['Improved Brutal Strike'],
				15: ['Persistent Rage'],
				17: ['Improved Brutal Strike'],
				18: ['Indomitable Might'],
				20: ['Primal Champion']
			},
			{ subclass: [3, 6, 10, 14] }
		),
		columns: [
			{
				name: 'Rages',
				values: [2, 2, 3, 3, 3, 4, 4, 4, 4, 4, 4, 5, 5, 5, 5, 5, 6, 6, 6, 'Unlimited']
			},
			{ name: 'Rage Damage', values: steps('+2', [9, '+3'], [16, '+4']) },
			{ name: 'Weapon Mastery', values: steps(2, [4, 3], [10, 4]) }
		]
	},
	bard: {
		features: build(
			{
				1: ['Bardic Inspiration', 'Spellcasting'],
				2: ['Expertise', 'Jack of All Trades'],
				5: ['Font of Inspiration'],
				7: ['Countercharm'],
				9: ['Expertise'],
				10: ['Magical Secrets'],
				18: ['Superior Inspiration'],
				20: ['Words of Creation']
			},
			{ subclass: [3, 6, 14] }
		),
		columns: [{ name: 'Bardic Die', values: steps('d6', [5, 'd8'], [10, 'd10'], [15, 'd12']) }],
		cantrips: cantripSteps(2),
		prepared: PREP_FULL
	},
	cleric: {
		features: build(
			{
				1: ['Spellcasting', 'Divine Order'],
				2: ['Channel Divinity'],
				5: ['Sear Undead'],
				7: ['Blessed Strikes'],
				10: ['Divine Intervention'],
				14: ['Improved Blessed Strikes'],
				20: ['Greater Divine Intervention']
			},
			{ subclass: [3, 6, 17] }
		),
		columns: [{ name: 'Channel Divinity', values: steps('—', [2, 2], [6, 3], [18, 4]) }],
		cantrips: steps(3, [4, 4], [10, 5]),
		prepared: PREP_FULL
	},
	druid: {
		features: build(
			{
				1: ['Spellcasting', 'Druidic', 'Primal Order'],
				2: ['Wild Shape', 'Wild Companion'],
				5: ['Wild Resurgence'],
				7: ['Elemental Fury'],
				15: ['Improved Elemental Fury'],
				18: ['Beast Spells'],
				20: ['Archdruid']
			},
			{ subclass: [3, 6, 10, 14] }
		),
		columns: [{ name: 'Wild Shape', values: steps('—', [2, 2], [6, 3], [17, 4]) }],
		cantrips: cantripSteps(2),
		prepared: PREP_FULL
	},
	fighter: {
		features: build(
			{
				1: ['Fighting Style', 'Second Wind', 'Weapon Mastery'],
				2: ['Action Surge', 'Tactical Mind'],
				5: ['Extra Attack', 'Tactical Shift'],
				9: ['Indomitable', 'Tactical Master'],
				11: ['Two Extra Attacks'],
				13: ['Indomitable (2 uses)', 'Studied Attacks'],
				17: ['Action Surge (2 uses)', 'Indomitable (3 uses)'],
				20: ['Three Extra Attacks']
			},
			{ asi: [4, 6, 8, 12, 14, 16], subclass: [3, 7, 10, 15, 18] }
		),
		columns: [
			{ name: 'Second Wind', values: steps(2, [4, 3], [10, 4]) },
			{ name: 'Weapon Mastery', values: steps(3, [4, 4], [10, 5], [16, 6]) }
		]
	},
	monk: {
		features: build(
			{
				1: ['Martial Arts', 'Unarmored Defense'],
				2: ["Monk's Focus", 'Unarmored Movement', 'Uncanny Metabolism'],
				3: ['Deflect Attacks'],
				4: ['Slow Fall'],
				5: ['Extra Attack', 'Stunning Strike'],
				6: ['Empowered Strikes'],
				7: ['Evasion'],
				9: ['Acrobatic Movement'],
				10: ['Heightened Focus', 'Self-Restoration'],
				13: ['Deflect Energy'],
				14: ['Disciplined Survivor'],
				15: ['Perfect Focus'],
				18: ['Superior Defense'],
				20: ['Body and Mind']
			},
			{ subclass: [3, 6, 11, 17] }
		),
		columns: [
			{ name: 'Martial Arts', values: steps('1d6', [5, '1d8'], [11, '1d10'], [17, '1d12']) },
			{ name: 'Focus Points', values: lv((l) => (l < 2 ? '—' : l)) },
			{
				name: 'Unarmored Movement',
				values: steps(
					'—',
					[2, '+10 ft.'],
					[6, '+15 ft.'],
					[10, '+20 ft.'],
					[14, '+25 ft.'],
					[18, '+30 ft.']
				)
			}
		]
	},
	paladin: {
		features: build(
			{
				1: ['Lay On Hands', 'Spellcasting', 'Weapon Mastery'],
				2: ['Fighting Style', "Paladin's Smite"],
				3: ['Channel Divinity'],
				5: ['Extra Attack', 'Faithful Steed'],
				6: ['Aura of Protection'],
				9: ['Abjure Foes'],
				10: ['Aura of Courage'],
				11: ['Radiant Strikes'],
				14: ['Restoring Touch'],
				18: ['Aura Expansion']
			},
			{ subclass: [3, 7, 15, 20] }
		),
		columns: [{ name: 'Channel Divinity', values: steps('—', [3, 2], [11, 3]) }],
		prepared: PREP_HALF
	},
	ranger: {
		features: build(
			{
				1: ['Spellcasting', 'Favored Enemy', 'Weapon Mastery'],
				2: ['Deft Explorer', 'Fighting Style'],
				5: ['Extra Attack'],
				6: ['Roving'],
				9: ['Expertise'],
				10: ['Tireless'],
				13: ['Relentless Hunter'],
				14: ["Nature's Veil"],
				17: ['Precise Hunter'],
				18: ['Feral Senses'],
				20: ['Foe Slayer']
			},
			{ subclass: [3, 7, 11, 15] }
		),
		columns: [{ name: 'Favored Enemy', values: steps(2, [5, 3], [9, 4], [13, 5], [17, 6]) }],
		prepared: PREP_HALF
	},
	rogue: {
		features: build(
			{
				1: ['Expertise', 'Sneak Attack', "Thieves' Cant", 'Weapon Mastery'],
				2: ['Cunning Action'],
				3: ['Steady Aim'],
				5: ['Cunning Strike', 'Uncanny Dodge'],
				6: ['Expertise'],
				7: ['Evasion', 'Reliable Talent'],
				11: ['Improved Cunning Strike'],
				14: ['Devious Strikes'],
				15: ['Slippery Mind'],
				18: ['Elusive'],
				20: ['Stroke of Luck']
			},
			{ asi: [4, 8, 10, 12, 16], subclass: [3, 9, 13, 17] }
		),
		columns: [{ name: 'Sneak Attack', values: lv((l) => `${Math.ceil(l / 2)}d6`) }]
	},
	sorcerer: {
		features: build(
			{
				1: ['Spellcasting', 'Innate Sorcery'],
				2: ['Font of Magic', 'Metamagic'],
				5: ['Sorcerous Restoration'],
				7: ['Sorcery Incarnate'],
				10: ['Metamagic'],
				17: ['Metamagic'],
				20: ['Arcane Apotheosis']
			},
			{ subclass: [3, 6, 14, 18] }
		),
		columns: [
			{ name: 'Sorcery Points', values: lv((l) => (l < 2 ? '—' : l)) },
			{ name: 'Metamagic', values: steps('—', [2, 2], [10, 4], [17, 6]) }
		],
		cantrips: steps(4, [4, 5], [10, 6]),
		prepared: PREP_SORC
	},
	warlock: {
		features: build(
			{
				1: ['Eldritch Invocations', 'Pact Magic'],
				2: ['Magical Cunning'],
				9: ['Contact Patron'],
				11: ['Mystic Arcanum (level 6)'],
				13: ['Mystic Arcanum (level 7)'],
				15: ['Mystic Arcanum (level 8)'],
				17: ['Mystic Arcanum (level 9)'],
				20: ['Eldritch Master']
			},
			{ subclass: [3, 6, 10, 14] }
		),
		columns: [
			{
				name: 'Invocations',
				values: [1, 3, 3, 3, 5, 5, 6, 6, 7, 7, 7, 8, 8, 8, 9, 9, 9, 10, 10, 10]
			}
		],
		cantrips: cantripSteps(2),
		prepared: PREP_LOCK
	},
	wizard: {
		features: build(
			{
				1: ['Spellcasting', 'Ritual Adept', 'Arcane Recovery'],
				2: ['Scholar'],
				5: ['Memorize Spell'],
				18: ['Spell Mastery'],
				20: ['Signature Spells']
			},
			{ subclass: [3, 6, 10, 14] }
		),
		columns: [],
		cantrips: steps(3, [4, 4], [10, 5]),
		prepared: PREP_WIZ
	}
};

// Artificer (TCE): feature names per level come from the supplied TCE file; the class table is not in it.
PROGRESSION.artificer = {
	features: lv((l) =>
		(artificerDb.features as { level: number; name: string }[])
			.filter((f) => f.level === l)
			.map((f) => f.name)
	),
	// Infusions Known (4 at level 2, 6/8/10 at 6/10/14): TCE table not in the supplied file - unverified, general knowledge.
	columns: [{ name: 'Infusions Known', values: steps('—', [2, 4], [6, 6], [10, 8], [14, 10]) }],
	// Cantrips known: 2, 3 at level 10, 4 at level 14 (the TCE table is not in the supplied file: unverified, general knowledge)
	cantrips: steps<number>(2, [10, 3], [14, 4])
};

export const proficiencyAt = (level: number) => Math.ceil(level / 4) + 1;

export interface ProgressionRow {
	level: number;
	prof: number;
	features: string[];
	extras: (string | number)[];
	cantrips?: number;
	prepared?: number;
	slots: number[]; // per level 1..9 (0 = none)
	pact?: { count: number; level: number };
}

/** Full level 1–20 progression rows for a class. */
export function progressionRows(
	classId: string
): { columns: string[]; rows: ProgressionRow[] } | null {
	const p = PROGRESSION[classId];
	if (!p) return null;
	const rows = lv((level): ProgressionRow => {
		const s = spellSlots(classId, level);
		const slots = Array.from({ length: 9 }, (_, i) => s.slots[i] ?? 0);
		return {
			level,
			prof: proficiencyAt(level),
			features: p.features[level - 1],
			extras: p.columns.map((c) => c.values[level - 1]),
			cantrips: p.cantrips?.[level - 1],
			prepared: p.prepared?.[level - 1],
			slots,
			pact: s.pact ?? undefined
		};
	});
	return { columns: p.columns.map((c) => c.name), rows };
}

/** Allowed cantrips & prepared spells at a given level. */
export function spellLimits(classId: string, level: number, spellMod = 0) {
	const p = PROGRESSION[classId];
	const i = Math.min(20, Math.max(1, level)) - 1;
	// Artificer: prepared = spellcasting modifier + half the level (min 1)
	if (classId === 'artificer')
		return { cantrips: p?.cantrips?.[i] ?? 0, prepared: Math.max(1, spellMod + Math.floor(level / 2)) };
	return { cantrips: p?.cantrips?.[i] ?? 0, prepared: p?.prepared?.[i] ?? 0 };
}

/** All class features up to a level, by level. */
export function featuresUpTo(classId: string, level: number): { level: number; names: string[] }[] {
	const p = PROGRESSION[classId];
	if (!p) return [];
	return p.features
		.map((names, i) => ({ level: i + 1, names }))
		.filter((r) => r.level <= level && r.names.length);
}
