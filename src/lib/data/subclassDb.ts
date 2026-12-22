// Subclass database: real feature names/summaries per level, always-prepared subclass spells,
// default subclass, and the Circle of the Land land-type choice. Data: db/subclasses-xphb.json
// (built by scripts/build-db.mjs; see data/RULES-DSL.md "Subclass database").
import raw from './db/subclasses-xphb.json';
import { SUBCLASSES, findClass, findSubclass } from './content';
import { findSpell } from './spellDb';
import type { GrantedSpell } from '../rules/choices';

export interface SubFeature {
	level: number;
	name: string;
	summary: string;
}
export interface SubEffect {
	level: number;
	type: string;
	[k: string]: unknown;
}
export interface SubRecord {
	id: string;
	name: string;
	classId: string;
	sourceId: string;
	level: number;
	summary: string;
	/** false = written from memory (the repo's books lack the subclass text); verify before relying on it */
	verified: boolean;
	features: SubFeature[];
	grantedSpells: { level: number; spells: string[] }[];
	landSpells?: Record<string, { level: number; spells: string[] }[]>;
	effects?: SubEffect[];
	choices?: unknown[];
}

const RECORDS = (raw as { subclasses: SubRecord[] }).subclasses;
const BY_ID = new Map(RECORDS.map((r) => [r.id, r]));

export const subclassRecord = (id: string | undefined) => (id ? BY_ID.get(id) : undefined);

/** Placeholder names emitted by progression.ts; replaced by real names once a subclass is known. */
export const SUBCLASS_PLACEHOLDERS = ['Subclass', 'Subclass Feature'];

/** All features of the subclass up to `level`, in level order. */
export function subclassFeaturesUpTo(subclassId: string | undefined, level: number): SubFeature[] {
	return (subclassRecord(subclassId)?.features ?? []).filter((f) => f.level <= level);
}

/** Names of the subclass features gained exactly at `level`. */
export const subclassFeatureNamesAt = (subclassId: string | undefined, level: number) =>
	(subclassRecord(subclassId)?.features ?? []).filter((f) => f.level === level).map((f) => f.name);

/** A class-table row's feature names with placeholders swapped for the real subclass features. */
export function withSubclassNames(
	names: string[],
	level: number,
	subclassId: string | undefined
): string[] {
	if (!subclassRecord(subclassId)) return names;
	return [
		...names.filter((n) => !SUBCLASS_PLACEHOLDERS.includes(n)),
		...subclassFeatureNamesAt(subclassId, level)
	];
}

/** Sheet lines "Subclass 3: A, B" for every level with subclass features, in level order. */
export function subclassFeatureLines(subclassId: string | undefined, level: number): string[] {
	const rec = subclassRecord(subclassId);
	if (!rec || level < rec.level) return [];
	const byLevel = new Map<number, string[]>();
	for (const f of subclassFeaturesUpTo(subclassId, level))
		byLevel.set(f.level, [...(byLevel.get(f.level) ?? []), f.name]);
	return [...byLevel].map(([l, n]) => `${rec.name} ${l}: ${n.join(', ')}`);
}

/** 2014 spells that the 2024 spell database no longer lists (TCE subclass spell tables). */
const LEGACY_SPELL_LEVELS: Record<string, number> = { 'branding smite': 2 };

type Who = {
	classId: string;
	subclassId?: string;
	level: number;
	choices?: Record<string, string[]>;
};

/** Always-prepared subclass spells reached at the character's level (same shape as choices.ts GrantedSpell). */
export function subclassGrants(c: Who): GrantedSpell[] {
	const rec = subclassRecord(c.subclassId);
	if (!rec || rec.classId !== c.classId || c.level < rec.level) return [];
	const cls = findClass(c.classId);
	const ability =
		cls?.spellAbility ?? (c.classId === 'fighter' || c.classId === 'rogue' ? 'int' : null);
	const tables = [...rec.grantedSpells];
	if (rec.landSpells) {
		const land = c.choices?.['druid.land-type']?.[0];
		if (land && rec.landSpells[land]) tables.push(...rec.landSpells[land]);
	}
	const out: GrantedSpell[] = [];
	for (const t of tables) {
		if (t.level > c.level) continue;
		for (const name of t.spells) {
			const sp = findSpell(name);
			const level = sp?.level ?? LEGACY_SPELL_LEVELS[name.toLowerCase()];
			if (level === undefined) continue;
			out.push({ name: sp?.name ?? name, level, ability, source: `${rec.name} spells` });
		}
	}
	return out;
}

/** Subclass-gated creation choices (Circle of the Land land type), same shape as choices.ts ChoiceDef. */
export const SUBCLASS_CHOICES = RECORDS.flatMap((r) => (r.choices ?? []) as SubChoice[]).map(
	(d) => ({
		...d,
		pick: 1,
		options: d.options.map((o) => ({ ...o, effects: [] as never[] })),
		field: 'choices' as const
	})
);
interface SubChoice {
	id: string;
	classId: string;
	subclassId: string;
	level: number;
	label: string;
	kind: 'option';
	options: { id: string; label: string; note?: string }[];
}

const DEFAULT_SUB: Record<string, string> = {
	artificer: 'Alchemist',
	barbarian: 'Berserker',
	bard: 'Lore',
	cleric: 'Life',
	druid: 'Land',
	fighter: 'Champion',
	monk: 'Open Hand',
	paladin: 'Devotion',
	ranger: 'Hunter',
	rogue: 'Thief',
	sorcerer: 'Draconic',
	warlock: 'Fiend',
	wizard: 'Evoker'
};

/**
 * The subclass to give a character that has none (or whose subclass belongs to another class):
 * the class's favourite among the chosen sources, else the first available one. '' when level is too low.
 */
export function defaultSubclassId(c: {
	classId: string;
	level: number;
	sourceIds: string[];
	subclassId?: string;
}): string {
	const cur = findSubclass(c.subclassId ?? '');
	if (cur && cur.classId === c.classId) return cur.id;
	const pool = SUBCLASSES.filter(
		(s) => s.classId === c.classId && c.sourceIds.includes(s.sourceId) && s.level <= c.level
	);
	const want = DEFAULT_SUB[c.classId] ?? '';
	const ranked = [...pool].sort(
		(a, b) =>
			Number(b.name.includes(want) && b.sourceId === 'phb2024') -
				Number(a.name.includes(want) && a.sourceId === 'phb2024') ||
			Number(b.name.includes(want)) - Number(a.name.includes(want))
	);
	return ranked[0]?.id ?? '';
}
