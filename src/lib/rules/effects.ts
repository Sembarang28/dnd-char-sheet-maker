// Interpreter for src/lib/data/db/effects.json (DSL v2, see data/RULES-DSL.md).
// Pure functions: no import of engine.ts (engine imports this file).
import raw from '../data/db/effects.json';
import type { AbilityKey, Character } from '../types';

type Steps<T> = { steps: [number, T][] };
type Spec =
	| number
	| string
	| Steps<number | string>
	| { mod: AbilityKey; min?: number; mult?: number }
	| { level: number }
	| { perLevel: number; die: string };

interface Eff {
	type: string;
	[k: string]: unknown;
}
interface Entry {
	id: string;
	classId: string;
	subclassId?: string;
	from: number;
	to?: number;
	label: string;
	verified?: boolean;
	effects: Eff[];
}
const ENTRIES = (raw as unknown as { entries: Entry[] }).entries;

export type Recharge = 'short' | 'long' | 'turn';
export interface Resource {
	id: string;
	label: string;
	max: number;
	recharge: Recharge;
	/** 'one' = a Short Rest also restores one use. */
	shortRegain?: 'one' | 'none';
	/** True when the book says the uses are unlimited (Barbarian level 20). */
	unlimited?: boolean;
	verified: boolean;
}
export interface Rider {
	label: string;
	text: string;
}
export interface DieEntry {
	id: string;
	label: string;
	value: string;
}
export interface AcFormula {
	label: string;
	base: number;
	add: AbilityKey[];
	noShield: boolean;
}

export interface EffectCtx {
	classId: string;
	subclassId: string;
	level: number;
	choices: Record<string, string[]>;
	mods: Record<AbilityKey, number>;
	prof: number;
	/** 'none' | 'light' | 'medium' | 'heavy' */
	armorKind: 'none' | 'light' | 'medium' | 'heavy';
	shield: boolean;
}

export interface EffectResult {
	acFormulas: AcFormula[];
	acBonus: number;
	speedBonus: number;
	initiativeBonus: number;
	initiativeAdvantage: boolean;
	saveBonus: number;
	saveProfs: AbilityKey[];
	/** skill id -> bonus */
	skillBonus: Record<string, number>;
	/** half-proficiency (Jack of All Trades) applies to non-proficient skills */
	halfProfSkills: boolean;
	skillFloor: number | null;
	hpFlat: number;
	extraAttacks: number;
	dice: DieEntry[];
	attackRiders: Rider[];
	resources: Resource[];
	notes: string[];
	sources: string[];
}

const ALL: AbilityKey[] = ['str', 'dex', 'con', 'int', 'wis', 'cha'];

export const armorKind = (armorId: string): EffectCtx['armorKind'] =>
	['padded', 'leather', 'studded'].includes(armorId)
		? 'light'
		: ['hide', 'chain-shirt', 'scale', 'breastplate', 'half-plate'].includes(armorId)
			? 'medium'
			: ['ring', 'chain-mail', 'splint', 'plate'].includes(armorId)
				? 'heavy'
				: 'none';

const isSteps = (s: Spec): s is Steps<number | string> =>
	typeof s === 'object' && s !== null && 'steps' in s;

/** Resolve a value spec for a given context. */
export function resolve(s: Spec, ctx: Pick<EffectCtx, 'level' | 'mods' | 'prof'>): number | string {
	if (typeof s === 'number' || typeof s === 'string') return s;
	if (isSteps(s)) {
		let v: number | string = s.steps[0][1];
		for (const [from, val] of s.steps) if (ctx.level >= from) v = val;
		return v;
	}
	if ('mod' in s) return Math.max(s.min ?? -Infinity, ctx.mods[s.mod]) * (s.mult ?? 1);
	if ('level' in s) return ctx.level * s.level;
	return `${Math.ceil(ctx.level * s.perLevel)}${s.die}`;
}
const num = (s: Spec, ctx: EffectCtx) => Number(resolve(s, ctx));

/** Capstone ability increases (Primal Champion, Body and Mind...). */
export function capstoneBonuses(
	c: Pick<Character, 'classId' | 'level' | 'subclassId'>
): { bonus: Partial<Record<AbilityKey, number>>; max: number } | null {
	for (const e of ENTRIES)
		if (e.classId === c.classId && c.level >= e.from && (!e.to || c.level <= e.to))
			for (const f of e.effects)
				if (f.type === 'capstone')
					return {
						bonus: f.abilities as Partial<Record<AbilityKey, number>>,
						max: f.max as number
					};
	return null;
}

/** Apply capstone bonuses to a set of scores (never lowers a score already above the cap). */
export function applyCapstone<T extends Record<AbilityKey, number>>(
	scores: T,
	c: Pick<Character, 'classId' | 'level' | 'subclassId'>
): T {
	const cap = capstoneBonuses(c);
	if (!cap) return scores;
	const out = { ...scores };
	for (const k of ALL) {
		const b = cap.bonus[k];
		if (b) out[k] = Math.max(out[k], Math.min(cap.max, out[k] + b));
	}
	return out;
}

const subclassOk = (e: Entry, ctx: EffectCtx) => !e.subclassId || e.subclassId === ctx.subclassId;

export function computeEffects(ctx: EffectCtx): EffectResult {
	const r: EffectResult = {
		acFormulas: [],
		acBonus: 0,
		speedBonus: 0,
		initiativeBonus: 0,
		initiativeAdvantage: false,
		saveBonus: 0,
		saveProfs: [],
		skillBonus: {},
		halfProfSkills: false,
		skillFloor: null,
		hpFlat: 0,
		extraAttacks: 1,
		dice: [],
		attackRiders: [],
		resources: [],
		notes: [],
		sources: []
	};
	const resMap = new Map<string, Resource>();
	const pendingRiders: Rider[] = [];
	const chosen = (req: { id: string; value: string }) => ctx.choices?.[req.id]?.[0] === req.value;

	for (const e of ENTRIES) {
		if (e.classId !== ctx.classId || ctx.level < e.from || (e.to && ctx.level > e.to)) continue;
		if (!subclassOk(e, ctx)) continue;
		for (const f of e.effects) {
			const req = f.requiresChoice as { id: string; value: string } | undefined;
			if (req && !chosen(req)) continue;
			switch (f.type) {
				case 'ac-formula':
					if (ctx.armorKind === 'none' && !(f.noShield && ctx.shield))
						r.acFormulas.push({
							label: e.label,
							base: f.base as number,
							add: f.add as AbilityKey[],
							noShield: !!f.noShield
						});
					break;
				case 'ac-bonus':
					if (!f.requiresArmor || ctx.armorKind !== 'none') r.acBonus += f.value as number;
					break;
				case 'speed':
					if (f.notHeavy && ctx.armorKind === 'heavy') break;
					if (f.noArmor && ctx.armorKind !== 'none') break;
					if (f.noShield && ctx.shield) break;
					r.speedBonus += num(f.value as Spec, ctx);
					break;
				case 'initiative':
					if (f.value === 'half-prof') r.initiativeBonus += Math.floor(ctx.prof / 2);
					else r.initiativeBonus += num(f.value as Spec, ctx);
					break;
				case 'initiative-advantage':
					r.initiativeAdvantage = true;
					break;
				case 'save-bonus':
					r.saveBonus += num(f.value as Spec, ctx);
					break;
				case 'save-prof':
					for (const k of f.saves === 'all' ? ALL : (f.saves as AbilityKey[]))
						if (!r.saveProfs.includes(k)) r.saveProfs.push(k);
					break;
				case 'skill-bonus':
					if (f.value === 'half-prof') r.halfProfSkills = true;
					else
						for (const s of f.skills as string[])
							r.skillBonus[s] = (r.skillBonus[s] ?? 0) + num(f.value as Spec, ctx);
					break;
				case 'skill-floor':
					r.skillFloor = f.value as number;
					break;
				case 'hp-flat':
					r.hpFlat += num(f.value as Spec, ctx);
					break;
				case 'attack-count':
					r.extraAttacks = Math.max(r.extraAttacks, num(f.value as Spec, ctx));
					break;
				case 'die':
					r.dice = r.dice.filter((d) => d.id !== f.id);
					r.dice.push({
						id: f.id as string,
						label: f.label as string,
						value: String(
							(f.format as string | undefined)?.replace(
								'{v}',
								String(resolve(f.value as Spec, ctx))
							) ?? resolve(f.value as Spec, ctx)
						)
					});
					break;
				case 'rider':
					pendingRiders.push({ label: f.label as string, text: f.text as string });
					break;
				case 'resource': {
					const spec = f.max as Spec;
					const unl = f.unlimitedFrom && ctx.level >= (f.unlimitedFrom as number);
					resMap.set(f.id as string, {
						id: f.id as string,
						label: f.label as string,
						max: unl ? 0 : Number(resolve(spec, ctx)),
						recharge: f.recharge as Recharge,
						shortRegain: f.shortRegain as 'one' | 'none' | undefined,
						unlimited: unl ? true : undefined,
						verified: e.verified !== false
					});
					break;
				}
				case 'note':
					r.notes.push(f.text as string);
					break;
			}
		}
		r.sources.push(e.label);
	}
	r.resources = [...resMap.values()];
	// expand {die-id} placeholders in rider text
	r.attackRiders = pendingRiders.map((p) => ({
		label: p.label,
		text: p.text.replace(/\{([a-z-]+)\}/g, (_, id) => r.dice.find((d) => d.id === id)?.value ?? '')
	}));
	return r;
}

/** Remaining uses of a resource (max - used). */
export const resourceLeft = (res: Resource, used: Record<string, number> | undefined) =>
	Math.max(0, res.max - (used?.[res.id] ?? 0));

/** Reset counters on a rest. Short rest: 'short' resources; 'one'-regain ones get +1. Long rest: everything. */
export function restResources(
	resources: Resource[],
	used: Record<string, number>,
	kind: 'short' | 'long'
): Record<string, number> {
	const out = { ...used };
	for (const r of resources) {
		if (kind === 'long' || r.recharge === 'turn') delete out[r.id];
		else if (r.recharge === 'short') delete out[r.id];
		else if (r.shortRegain === 'one' && out[r.id]) out[r.id] = Math.max(0, out[r.id] - 1);
	}
	return out;
}
