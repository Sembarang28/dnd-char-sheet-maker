// Interpreter for data-driven creation choices (class AND species). See data/RULES-DSL.md
// and src/lib/data/db/class-choices.json.
import raw from '../data/db/class-choices.json';
import { FEATS } from '../data/featDb';
import { SKILLS } from '../data/content';
import { SPELL_DB, type SpellRow } from '../data/spellDb';
import { SUBCLASS_CHOICES, subclassGrants } from '../data/subclassDb';
import { originEffects } from '../data/origins';
import type { Character, Issue } from '../types';

export type Effect =
	| { type: 'proficiency'; kind: 'weapon' | 'armor' | 'tool' | 'skill' | 'language'; value: string }
	| { type: 'extra-cantrips'; list: string; count: number }
	| {
			type: 'choose-spells';
			list: string;
			level: number;
			count: number;
			countsAs: string;
			swap?: string;
			/** only Ritual spells (Pact of the Tome); list 'any' = every class list */
			ritual?: boolean;
	  }
	| {
			type: 'grant-spells';
			ability: string;
			spells: { name: string; level: number; from: number }[];
	  }
	| { type: 'stat'; target: 'speed' | 'darkvision' | 'hp-per-level'; value: number }
	| { type: 'resistance'; value: string }
	/** Adds an ability modifier to a spell's damage (Agonizing Blast). */
	| { type: 'damage-bonus'; spell: string; ability: string }
	| { type: 'note'; text: string };

/** Prerequisites of one option inside a 'multi' choice (invocations, Wild Shape forms, ...). */
export interface Requires {
	level?: number;
	/** at least one of these option ids of the SAME choice must be selected */
	options?: string[];
	/** a cantrip/spell that must be known (on the character's spell list) */
	spell?: string;
}

/** Config of a 'spells' choice (Mystic Arcanum, Magical Secrets, spellbook). */
export interface SpellsCfg {
	lists: string[];
	exclude?: string[];
	minLevel: number;
	/** number, or 'caster' = highest spell level of a full caster at the character's level */
	maxLevel: number | 'caster';
	countsAs: string;
	/** 'spells' = rows in character.spells tagged with `from`; 'choices' = names kept in character.choices (spellbook) */
	store: 'spells' | 'choices';
	/** the picks replace prepared-spell slots (Magical Secrets) */
	countsPrepared?: boolean;
	prefer?: string[];
}

export interface ChoiceOption {
	id: string;
	label: string;
	note?: string;
	effects: Effect[];
	requires?: Requires;
	/** Weapon Mastery property of a weapon option */
	mastery?: string;
	/** extra cost text (Metamagic: "2 Sorcery Points") */
	cost?: string;
}
export interface ChoiceDef {
	id: string;
	classId?: string;
	speciesId?: string;
	level: number;
	label: string;
	kind: 'option' | 'expertise' | 'skill' | 'multi' | 'spells';
	pick: number;
	/** 20 values: how many to pick at each class level (overrides `pick`) */
	pickByLevel?: number[];
	options: ChoiceOption[];
	only?: string[];
	/** the choice is only active while this option of another choice is selected */
	when?: { choice: string; option: string };
	/** autofill order for 'multi' choices (option ids) */
	prefer?: string[];
	/** list every selected option on the sheet with its short description */
	detail?: boolean;
	/** 'multi' choice of weapons: selections become Weapon Mastery entries */
	weapons?: boolean;
	spells?: SpellsCfg;
	/** choice only exists while this subclass is selected (e.g. Circle of the Land land type) */
	subclassId?: string;
	/** field used for validation messages ('choices' for class, 'speciesChoices' for species) */
	field: 'choices' | 'speciesChoices' | 'expertise';
}

type RawOption = {
	id: string;
	label: string;
	note?: string;
	effects?: Effect[];
	requires?: Requires;
	mastery?: string;
	cost?: string;
};
type RawChoice = {
	id: string;
	classId?: string;
	speciesId?: string;
	level: number;
	label: string;
	kind: 'option' | 'expertise' | 'skill' | 'multi' | 'spells';
	pick?: number;
	pickByLevel?: number[];
	when?: { choice: string; option: string };
	prefer?: string[];
	detail?: boolean;
	weapons?: boolean;
	spells?: SpellsCfg;
	options?: RawOption[] | string[];
	extraOptions?: RawOption[];
	fromFeats?: string;
	only?: string[];
};

export const CHOICES: ChoiceDef[] = [
	...((raw.choices as unknown as RawChoice[]).map((r) => {
		const fromFeats = r.fromFeats
			? FEATS.filter((f) => f.sourceId === 'phb2024' && f.category === r.fromFeats).map((f) => ({
					id: f.id,
					label: f.name,
					note: f.desc,
					effects: [] as Effect[]
				}))
			: [];
		const base: RawOption[] = ((r.options ?? []) as (string | RawOption)[]).map((o) =>
			typeof o === 'string' ? { id: o, label: o } : o
		);
		const options = [...base, ...fromFeats, ...(r.extraOptions ?? [])].map((o) => ({
			...o,
			effects: o.effects ?? []
		}));
		return {
			id: r.id,
			classId: r.classId,
			speciesId: r.speciesId,
			level: r.level,
			label: r.label,
			kind: r.kind,
			pick: r.pickByLevel ? Math.max(...r.pickByLevel) : (r.pick ?? 1),
			pickByLevel: r.pickByLevel,
			options,
			only: r.only,
			when: r.when,
			prefer: r.prefer,
			detail: r.detail,
			weapons: r.weapons,
			spells: r.spells,
			field: r.kind === 'expertise' ? 'expertise' : r.speciesId ? 'speciesChoices' : 'choices'
		};
	}) as ChoiceDef[]),
	...(SUBCLASS_CHOICES as unknown as ChoiceDef[])
];

type Who = Pick<Character, 'classId' | 'speciesId' | 'level' | 'choices'> & { subclassId?: string };

export const pendingChoices = (
	c: Pick<Character, 'classId' | 'speciesId' | 'level'> &
		Partial<Pick<Character, 'choices'>> & { subclassId?: string }
) =>
	CHOICES.filter(
		(d) =>
			c.level >= d.level &&
			(!d.subclassId || d.subclassId === c.subclassId) &&
			(!d.when || (c.choices?.[d.when.choice] ?? []).includes(d.when.option)) &&
			((d.classId && d.classId === c.classId) || (d.speciesId && d.speciesId === c.speciesId))
	);

export const picked = (c: Pick<Character, 'choices'>, id: string) => c.choices?.[id] ?? [];

export function selectedOption(
	c: Pick<Character, 'choices'>,
	d: ChoiceDef
): ChoiceOption | undefined {
	return d.options.find((o) => o.id === picked(c, d.id)[0]);
}

export interface GrantedSpell {
	name: string;
	level: number;
	ability: string | null; // 'int' | 'wis' | 'cha' | null
	source: string;
}
export interface ChoiceEffects {
	proficiencies: { kind: string; value: string; from: string }[];
	extraCantrips: { list: string; count: number }[];
	spellPicks: {
		choiceId: string;
		list: string;
		/** every class list the spells may come from ('any' = all lists) */
		lists: string[];
		/** lists whose spells are NOT eligible (they are plain prepared spells) */
		exclude?: string[];
		level: number;
		maxLevel: number;
		count: number;
		countsAs: string;
		label: string;
		ritual?: boolean;
		countsPrepared?: boolean;
		prefer?: string[];
	}[];
	/** Weapon Mastery picks: weapon name + property */
	masteries: { weapon: string; mastery: string; from: string }[];
	/** ability bonus added to a spell's damage (Agonizing Blast) */
	damageBonuses: { spell: string; ability: string; source: string }[];
	/** prepared-spell slots taken by picks that count as prepared (Magical Secrets) */
	preparedReserved: number;
	/** the Wizard's spellbook (names of level 1+ spells) */
	spellbook: string[];
	grants: GrantedSpell[];
	stats: { speed?: number; darkvision?: number; hpPerLevel: number };
	resistances: string[];
	notes: string[];
}

const speciesFixed = (raw as unknown as { speciesEffects: Record<string, Effect[]> })
	.speciesEffects;

/** Fold all effects (class choices, species choices, fixed species traits) into one summary. */
export function choiceEffects(c: Who): ChoiceEffects {
	const out: ChoiceEffects = {
		proficiencies: [],
		extraCantrips: [],
		spellPicks: [],
		masteries: [],
		damageBonuses: [],
		preparedReserved: 0,
		spellbook: [],
		grants: [],
		stats: { hpPerLevel: 0 },
		resistances: [],
		notes: []
	};
	const apply = (e: Effect, label: string, choiceId?: string) => {
		if (e.type === 'proficiency')
			out.proficiencies.push({ kind: e.kind, value: e.value, from: label });
		else if (e.type === 'extra-cantrips') out.extraCantrips.push({ list: e.list, count: e.count });
		else if (e.type === 'choose-spells' && choiceId)
			out.spellPicks.push({
				choiceId,
				list: e.list,
				lists: [e.list],
				level: e.level,
				maxLevel: e.level,
				count: e.count,
				countsAs: e.countsAs,
				label,
				ritual: e.ritual
			});
		else if (e.type === 'grant-spells') {
			const ability = e.ability.startsWith('choice:')
				? (picked(c, e.ability.slice(7))[0] ?? null)
				: e.ability;
			for (const s of e.spells)
				if (c.level >= s.from)
					out.grants.push({ name: s.name, level: s.level, ability, source: label });
		} else if (e.type === 'stat') {
			if (e.target === 'speed') out.stats.speed = Math.max(out.stats.speed ?? 0, e.value);
			if (e.target === 'darkvision')
				out.stats.darkvision = Math.max(out.stats.darkvision ?? 0, e.value);
			if (e.target === 'hp-per-level') out.stats.hpPerLevel += e.value;
		} else if (e.type === 'resistance') {
			if (!out.resistances.includes(e.value)) out.resistances.push(e.value);
		} else if (e.type === 'damage-bonus')
			out.damageBonuses.push({ spell: e.spell, ability: e.ability, source: label });
		else if (e.type === 'note') out.notes.push(e.text);
	};
	for (const e of speciesFixed[c.speciesId] ?? []) apply(e, 'Species trait');
	out.grants.push(...subclassGrants(c));
	out.grants.push(...originEffects(c).grants); // origin feats (Magic Initiate)
	for (const d of pendingChoices(c)) {
		if (d.kind === 'multi') {
			const sel = picked(c, d.id)
				.map((id) => d.options.find((o) => o.id === id))
				.filter((o): o is ChoiceOption => !!o);
			sel.forEach((o) => {
				let n = 0;
				for (const e of o.effects) apply(e, `${d.label}: ${o.label}`, `${d.id}:${o.id}#${n++}`);
				if (d.weapons && o.mastery)
					out.masteries.push({ weapon: o.label, mastery: o.mastery, from: d.label });
				if (d.detail)
					out.notes.push(
						`${d.label}: ${o.label}${o.cost ? ` (${o.cost})` : ''}${o.note ? ` - ${o.note}` : ''}`
					);
			});
			if (!d.detail && sel.length)
				out.notes.push(
					`${d.label}: ${sel.map((o) => (o.mastery ? `${o.label} (${o.mastery})` : o.label)).join(', ')}`
				);
			continue;
		}
		if (d.kind === 'spells' && d.spells) {
			const n = pickOf(d, c.level);
			const cfg = d.spells;
			if (cfg.store === 'choices') {
				out.spellbook.push(...picked(c, d.id));
				if (picked(c, d.id).length)
					out.notes.push(`${d.label}: ${picked(c, d.id).length} spells in your spellbook`);
			} else if (n > 0) {
				out.spellPicks.push({
					choiceId: d.id,
					list: cfg.lists[0],
					lists: cfg.lists,
					exclude: cfg.exclude,
					level: cfg.minLevel,
					maxLevel: cfg.maxLevel === 'caster' ? casterMaxLevel(c.level) : cfg.maxLevel,
					count: n,
					countsAs: cfg.countsAs,
					label: d.label,
					countsPrepared: cfg.countsPrepared,
					prefer: cfg.prefer
				});
				if (cfg.countsPrepared) out.preparedReserved += n;
			}
			continue;
		}
		if (d.kind !== 'option') continue;
		const o = selectedOption(c, d);
		for (const e of o?.effects ?? []) apply(e, `${d.label}: ${o!.label}`, d.id);
	}
	// The same spell can be granted by several sources (species + Magic Initiate, ...): show it once, keep every source.
	const merged = new Map<string, GrantedSpell>();
	for (const g of out.grants) {
		const key = g.name.toLowerCase();
		const prev = merged.get(key);
		if (!prev) merged.set(key, { ...g });
		else {
			if (!prev.source.split(' + ').includes(g.source)) prev.source += ` + ${g.source}`;
			prev.ability ??= g.ability;
		}
	}
	out.grants = [...merged.values()];
	return out;
}

/** How many picks a choice grants at a class level. */
export const pickOf = (d: Pick<ChoiceDef, 'pick' | 'pickByLevel'>, level: number) =>
	d.pickByLevel ? (d.pickByLevel[Math.min(20, Math.max(1, level)) - 1] ?? 0) : d.pick;

/** Highest spell level of a full caster at a class level. */
export const casterMaxLevel = (level: number) => Math.min(9, Math.ceil(level / 2));

type KnowsSpells = Pick<Character, 'level' | 'choices'> & Partial<Pick<Character, 'spells'>>;

const reqText = (r: Requires, d: ChoiceDef) => {
	const parts: string[] = [];
	if (r.level) parts.push(`level ${r.level}+`);
	if (r.options)
		parts.push(r.options.map((id) => d.options.find((o) => o.id === id)?.label ?? id).join(' or '));
	if (r.spell) parts.push(`${r.spell} known`);
	return parts.join(', ');
};
export const requiresText = (o: ChoiceOption, d: ChoiceDef) =>
	o.requires ? reqText(o.requires, d) : '';

/**
 * Is an option of a 'multi' choice available? `sel` = ids currently selected.
 * A required cantrip is only enforced once the character has picked cantrips (the spell step
 * comes after the class step); until then the option is allowed.
 */
export function optionAvailable(c: KnowsSpells, o: ChoiceOption, sel: string[]): boolean {
	const r = o.requires;
	if (!r) return true;
	if (r.level && c.level < r.level) return false;
	if (r.options && !r.options.some((id) => sel.includes(id))) return false;
	if (r.spell) {
		const spells = c.spells ?? [];
		if (spells.some((s) => s.level === 0 && !s.from)) {
			const want = r.spell.toLowerCase();
			if (!spells.some((s) => s.name.toLowerCase() === want)) return false;
		}
	}
	return true;
}

/** Drop picks of a 'multi' choice whose prerequisite is no longer met (iterates to a fixed point). */
export function pruneMulti(c: KnowsSpells, d: ChoiceDef, sel: string[]) {
	let cur = sel.filter((id) => d.options.some((o) => o.id === id));
	for (;;) {
		const next = cur.filter((id) =>
			optionAvailable(
				c,
				d.options.find((o) => o.id === id)!,
				cur
			)
		);
		if (next.length === cur.length) return next;
		cur = next;
	}
}

/** Fill a 'multi' choice with valid picks (keeps valid existing ones; autofill order = `prefer`, then data order). */
export function autoPickMulti(c: KnowsSpells, d: ChoiceDef): string[] {
	const need = Math.min(pickOf(d, c.level), d.options.length);
	let sel = pruneMulti(c, d, picked(c, d.id)).slice(0, need);
	const order = [
		...(d.prefer ?? []).map((id) => d.options.find((o) => o.id === id)).filter((o) => !!o),
		...d.options
	] as ChoiceOption[];
	let progress = true;
	while (sel.length < need && progress) {
		progress = false;
		for (const o of order) {
			if (sel.length >= need) break;
			if (sel.includes(o.id)) continue;
			if (optionAvailable(c, o, sel)) {
				sel = [...sel, o.id];
				progress = true;
			}
		}
	}
	return sel;
}

/** Eligible spells for a pick (class lists, level range, ritual filter, excluded lists). */
export function spellPool(
	p: Pick<
		ChoiceEffects['spellPicks'][number],
		'lists' | 'exclude' | 'level' | 'maxLevel' | 'ritual'
	>,
	sourceIds?: string[]
): SpellRow[] {
	return SPELL_DB.filter(
		(s) =>
			s.level >= p.level &&
			s.level <= p.maxLevel &&
			(!p.ritual || s.ritual) &&
			(!sourceIds || sourceIds.includes(s.sourceId)) &&
			(p.lists.includes('any') || p.lists.some((l) => s.classes.includes(l))) &&
			!(p.exclude ?? []).some((l) => s.classes.includes(l))
	);
}

/** Fill a spellbook choice: keep valid picks, then preferred spells, then a spread over all spell levels. */
export function autoPickBook(
	c: Pick<Character, 'level' | 'choices' | 'sourceIds'>,
	d: ChoiceDef,
	extraPrefer: string[] = []
): string[] {
	const cfg = d.spells;
	if (!cfg) return [];
	const need = pickOf(d, c.level);
	const max = cfg.maxLevel === 'caster' ? casterMaxLevel(c.level) : cfg.maxLevel;
	const pool = spellPool(
		{ lists: cfg.lists, level: cfg.minLevel, maxLevel: max },
		c.sourceIds
	).sort((a, b) => a.name.localeCompare(b.name));
	const names = new Set(pool.map((s) => s.name));
	const sel = picked(c, d.id)
		.filter((n) => names.has(n))
		.slice(0, need);
	const add = (n: string) => {
		if (sel.length < need && names.has(n) && !sel.includes(n)) sel.push(n);
	};
	for (const n of [...(cfg.prefer ?? []), ...extraPrefer]) add(n);
	// spread the remaining picks over the spell levels, highest level first
	const byLevel = Array.from({ length: max }, (_, i) =>
		pool.filter((s) => s.level === max - i).map((s) => s.name)
	);
	let more = true;
	while (sel.length < need && more) {
		more = false;
		for (const lvl of byLevel) {
			const n = lvl.find((x) => !sel.includes(x));
			if (n && sel.length < need) {
				sel.push(n);
				more = true;
			}
		}
	}
	return sel;
}

/** Wizard spellbook size: 6 level 1 spells, +2 per level after 1. */
export const spellbookSize = (level: number) => 6 + 2 * (Math.max(1, level) - 1);

/** Mastery property of a weapon (matched against attack-row names), or undefined. */
export function masteryFor(c: Who, attackName: string): string | undefined {
	const n = attackName.toLowerCase();
	for (const m of choiceEffects(c).masteries) {
		const w = m.weapon.toLowerCase();
		if (n === w || n === `${w}s` || new RegExp(`\\b${w.replace(/[^a-z ]/g, '')}s?\\b`).test(n))
			return m.mastery;
	}
	return undefined;
}

/** Spell damage bonus from invocations (Agonizing Blast): the ability key to add, or undefined. */
export function spellDamageBonus(c: Who, spellName: string): string | undefined {
	return choiceEffects(c).damageBonuses.find(
		(b) => b.spell.toLowerCase() === spellName.toLowerCase()
	)?.ability;
}

/** Skill proficiencies picked in "skill" choices (Skillful, Keen Senses, ...). */
export const skillChoicePicks = (c: Who): string[] =>
	pendingChoices(c)
		.filter((d) => d.kind === 'skill')
		.flatMap((d) => picked(c, d.id));

/** Skills with Expertise from class choices plus manually set expertise. */
export function effectiveExpertise(c: Who & Pick<Character, 'expertise'>): string[] {
	const fromChoices = pendingChoices(c)
		.filter((d) => d.kind === 'expertise')
		.flatMap((d) => picked(c, d.id));
	return [...new Set([...(c.expertise ?? []), ...fromChoices])];
}

/** Skills the player may still pick for an expertise choice. */
export function expertiseOptions(c: Character, d: ChoiceDef, proficient: Set<string>): string[] {
	const others = new Set(
		pendingChoices(c)
			.filter((x) => x.kind === 'expertise' && x.id !== d.id)
			.flatMap((x) => picked(c, x.id))
	);
	return [...proficient].filter((s) => (!d.only || d.only.includes(s)) && !others.has(s));
}

/** Skills a "skill" choice may take: its own list (or any) minus skills already known. */
export function skillOptions(c: Character, d: ChoiceDef, known: Set<string>): string[] {
	const pool = d.options.length ? d.options.map((o) => o.id) : SKILLS.map((s) => s.id);
	const others = new Set(
		pendingChoices(c)
			.filter((x) => x.kind === 'skill' && x.id !== d.id)
			.flatMap((x) => picked(c, x.id))
	);
	return pool.filter((s) => !known.has(s) && !others.has(s));
}

/** `known` = skills from background and class (not from these skill choices). */
export function validateChoices(
	c: Character,
	proficient: Set<string>,
	known: Set<string>
): Issue[] {
	const issues: Issue[] = [];
	for (const d of pendingChoices(c)) {
		const sel = picked(c, d.id);
		if (d.kind === 'option') {
			if (sel.length !== 1 || !d.options.some((o) => o.id === sel[0]))
				issues.push({
					level: 'error',
					field: d.field,
					message: `Choose an option for ${d.label}.`
				});
		} else if (d.kind === 'skill') {
			const opts = skillOptions(c, d, known);
			const need = Math.min(d.pick, opts.length);
			if (sel.length !== need || sel.some((s) => !opts.includes(s)))
				issues.push({
					level: 'error',
					field: d.field,
					message: `${d.label}: choose ${need} skill${need === 1 ? '' : 's'}.`
				});
		} else if (d.kind === 'multi') {
			const need = Math.min(pickOf(d, c.level), d.options.length);
			if (sel.length !== need || new Set(sel).size !== sel.length)
				issues.push({
					level: 'error',
					field: d.field,
					message: `${d.label}: choose ${need} (${sel.length} selected).`
				});
			for (const id of sel) {
				const o = d.options.find((x) => x.id === id);
				if (!o)
					issues.push({
						level: 'error',
						field: d.field,
						message: `${d.label}: unknown option "${id}".`
					});
				else if (!optionAvailable(c, o, sel))
					issues.push({
						level: 'error',
						field: d.field,
						message: `${d.label}: ${o.label} requires ${requiresText(o, d)}.`
					});
			}
		} else if (d.kind === 'spells') {
			if (d.spells?.store === 'choices') {
				const need = pickOf(d, c.level);
				const pool = new Set(
					spellPool({
						lists: d.spells.lists,
						level: d.spells.minLevel,
						maxLevel:
							typeof d.spells.maxLevel === 'number' ? d.spells.maxLevel : casterMaxLevel(c.level)
					}).map((s) => s.name)
				);
				if (
					sel.length !== need ||
					new Set(sel).size !== sel.length ||
					sel.some((n) => !pool.has(n))
				)
					issues.push({
						level: 'error',
						field: d.field,
						message: `${d.label}: choose ${need} spells (${sel.length} selected).`
					});
			}
		} else {
			const opts = expertiseOptions(c, d, proficient);
			const need = Math.min(d.pick, opts.length);
			if (sel.length !== need || sel.some((s) => !opts.includes(s)))
				issues.push({
					level: 'error',
					field: d.field,
					message: `${d.label}: choose ${need} skill${need === 1 ? '' : 's'}.`
				});
		}
	}
	for (const p of choiceEffects(c).spellPicks) {
		const have = c.spells.filter((s) => s.from === p.choiceId).length;
		if (have !== p.count)
			issues.push({
				level: 'error',
				field: 'choices',
				message: `${p.label}: choose ${p.count} ${p.level === 0 && p.maxLevel === 0 ? 'cantrips' : 'spells'}${p.lists[0] === 'any' ? '' : ` (${p.lists.join('/')} list)`} (${have} selected).`
			});
	}
	const fx = choiceEffects(c);
	if (fx.spellbook.length) {
		const book = new Set(fx.spellbook.map((n) => n.toLowerCase()));
		const out = c.spells.filter(
			(s) => s.level > 0 && !s.from && s.prepared && !book.has(s.name.toLowerCase())
		);
		if (out.length)
			issues.push({
				level: 'warning',
				field: 'choices',
				message: `Wizard prepared spells must be in your spellbook: ${out.map((s) => s.name).join(', ')}.`
			});
	}
	return issues;
}

/** Which species traits grant Resistance to a damage type (from the species data). */
export function resistanceSources(type: string): string[] {
	const out: string[] = [];
	const has = (effects?: Effect[]) =>
		(effects ?? []).some((e) => e.type === 'resistance' && e.value === type);
	for (const [sp, effects] of Object.entries(speciesFixed))
		if (has(effects)) out.push(`${sp.charAt(0).toUpperCase()}${sp.slice(1)} (species trait)`);
	for (const d of CHOICES)
		for (const o of d.options)
			if (has(o.effects))
				out.push(
					`${d.speciesId ? d.speciesId.charAt(0).toUpperCase() + d.speciesId.slice(1) : d.label}: ${o.label}`
				);
	return out;
}
