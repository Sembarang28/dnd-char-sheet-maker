// 2024 Ability Score Improvement / Epic Boon system.
// Each slot (class feature "Ability Score Improvement" or "Epic Boon") holds one feat:
//  - 'ability-score-improvement': +2 to one ability, or +1 to two (max 20)
//  - any other General feat: its own +1 (see src/lib/data/db/asi-feats.json `abilityIncrease`)
//  - Epic Boon slot (level 19): an Epic Boon feat, +1 (max 30)
import rawFeats from '../data/db/asi-feats.json';
import { ABILITIES, findBackground, findClass, findSubclass } from '../data/content';
import { KITS } from '../data/kits';
import { featuresUpTo } from '../data/progression';
import type { AbilityKey, AbilityScores, AsiChoice, Character, Issue } from '../types';

export const ASI_FEAT_ID = 'ability-score-improvement';

interface RawFeat {
	id: string;
	name: string;
	category: string;
	prerequisite: {
		level: number | null;
		abilities: { options: AbilityKey[]; min: number }[];
		proficiency: string | null;
		spellcasting: boolean;
		text: string | null;
	};
	abilityIncrease: { options: AbilityKey[]; amount: number; max: number } | null;
	repeatable: boolean;
	benefits: { name: string; summary: string }[];
}

const FEATS = (rawFeats as unknown as RawFeat[]).filter(
	(f) => f.category === 'general' || f.category === 'epic-boon'
);
const byId = new Map(FEATS.map((f) => [f.id, f]));
export const findAsiFeat = (id: string) => byId.get(id);

export interface AsiSlot {
	id: string; // 'lvl4'
	level: number;
	kind: 'asi' | 'epic';
}

/** Slots a class has up to `level` (Fighter 6/14, Rogue 10 and the level-19 Epic Boon included). */
export function asiSlots(classId: string, level: number): AsiSlot[] {
	const out: AsiSlot[] = [];
	for (const row of featuresUpTo(classId, level))
		for (const n of row.names) {
			if (n === 'Ability Score Improvement')
				out.push({ id: `lvl${row.level}`, level: row.level, kind: 'asi' });
			if (n === 'Epic Boon') out.push({ id: `lvl${row.level}`, level: row.level, kind: 'epic' });
		}
	return out;
}

const cap = (s: AsiSlot) => (s.kind === 'epic' ? 30 : 20);
function bump(scores: AbilityScores, s: AsiSlot, ch: AsiChoice | undefined) {
	for (const [k, n] of pickIncreases(ch))
		scores[k] = Math.min(Math.max(scores[k], cap(s)), scores[k] + n);
}

/** Ability increases of a pick: [ability, amount][]. */
export function pickIncreases(ch: AsiChoice | undefined): [AbilityKey, number][] {
	if (!ch?.featId) return [];
	const f = byId.get(ch.featId);
	if (!f) return [];
	if (f.id === ASI_FEAT_ID) {
		const a = ch.abilities;
		if (a.length === 1) return [[a[0], 2]];
		if (a.length === 2 && a[0] !== a[1])
			return [
				[a[0], 1],
				[a[1], 1]
			];
		return [];
	}
	return f.abilityIncrease && ch.abilities[0] ? [[ch.abilities[0], f.abilityIncrease.amount]] : [];
}

/** Add every reachable ASI/feat pick to scores that already include background bonuses. */
export function applyAsi(
	scores: AbilityScores,
	c: Pick<Character, 'classId' | 'level'> & { asi?: Record<string, AsiChoice> }
): AbilityScores {
	const out = { ...scores };
	if (!c.asi) return out;
	for (const slot of asiSlots(c.classId, c.level)) bump(out, slot, c.asi[slot.id]);
	return out;
}

/** Saving-throw proficiencies granted by Resilient picks. */
export function asiSaveProficiencies(
	c: Pick<Character, 'classId' | 'level'> & { asi?: Record<string, AsiChoice> }
): AbilityKey[] {
	if (!c.asi) return [];
	return asiSlots(c.classId, c.level)
		.map((s) => c.asi![s.id])
		.filter((p) => p?.featId === 'resilient' && p.abilities[0])
		.map((p) => p.abilities[0]);
}

const TRAINING_ORDER = ['Light Armor Training', 'Medium Armor Training', 'Heavy Armor Training'];

function armorTraining(c: Character, taken: string[]): Set<string> {
	const prof = KITS[c.classId]?.armorProf ?? '';
	const s = new Set<string>();
	if (/All armor/i.test(prof)) TRAINING_ORDER.forEach((t) => s.add(t));
	if (/Light/i.test(prof)) s.add('Light Armor Training');
	if (/Medium/i.test(prof)) s.add('Medium Armor Training');
	if (/Shield/i.test(prof)) s.add('Shield Training');
	for (const id of taken) {
		if (id === 'lightly-armored') s.add('Light Armor Training');
		if (id === 'moderately-armored') {
			s.add('Medium Armor Training');
			s.add('Shield Training');
		}
		if (id === 'heavily-armored') s.add('Heavy Armor Training');
	}
	return s;
}

function hasSpellcasting(c: Character): boolean {
	const cls = findClass(c.classId);
	if (cls && cls.caster !== 'none') return true;
	const sub = findSubclass(c.subclassId);
	return !!sub && c.level >= sub.level && /Eldritch Knight|Arcane Trickster/i.test(sub.name);
}

/** Why a feat cannot be taken in this slot (null = eligible). */
export function featBlocker(
	c: Character,
	slot: AsiSlot,
	featId: string,
	scores: AbilityScores,
	taken: string[]
): string | null {
	const f = byId.get(featId);
	if (!f) return 'Unknown feat.';
	if (slot.kind === 'epic' ? f.category !== 'epic-boon' : f.category !== 'general')
		return slot.kind === 'epic' ? 'Choose an Epic Boon.' : 'Choose a General feat.';
	const p = f.prerequisite;
	if (p.level && slot.level < p.level) return `Requires level ${p.level}.`;
	for (const a of p.abilities)
		if (!a.options.some((k) => scores[k] >= a.min))
			return `Requires ${a.options.join('/').toUpperCase()} ${a.min}+.`;
	if (p.proficiency && !armorTraining(c, taken).has(p.proficiency))
		return `Requires ${p.proficiency}.`;
	if (p.spellcasting && !hasSpellcasting(c)) return 'Requires Spellcasting or Pact Magic.';
	if (!f.repeatable && taken.includes(f.id)) return 'Already taken.';
	return null;
}

/** Ability options a feat pick may raise (empty = no ability increase). */
export function featAbilityOptions(c: Character, featId: string): AbilityKey[] {
	const f = byId.get(featId);
	if (!f) return [];
	if (f.id === ASI_FEAT_ID) return ABILITIES.map((a) => a.key);
	let o = f.abilityIncrease?.options ?? [];
	if (f.id === 'resilient') {
		const saves: AbilityKey[] = findClass(c.classId)?.saves ?? [];
		o = o.filter((k) => !saves.includes(k));
	}
	return o;
}

/** Feats offered in a slot, with the blocker (if any) at that point of the build. */
export function slotOptions(c: Character, slotId: string) {
	const slots = asiSlots(c.classId, c.level);
	const { before, taken } = stateBefore(c, slots, slotId);
	const slot = slots.find((s) => s.id === slotId);
	if (!slot) return [];
	return FEATS.filter((f) =>
		slot.kind === 'epic' ? f.category === 'epic-boon' : f.category === 'general'
	)
		.map((f) => ({ id: f.id, name: f.name, blocker: featBlocker(c, slot, f.id, before, taken) }))
		.sort((a, b) =>
			a.id === ASI_FEAT_ID ? -1 : b.id === ASI_FEAT_ID ? 1 : a.name.localeCompare(b.name)
		);
}

/** Scores (background applied) and feats taken before a slot. */
export function baseScores(c: Character): AbilityScores {
	const out = { ...c.baseAbilities };
	for (const { key } of ABILITIES) out[key] = Math.min(20, out[key] + (c.bgBonus[key] ?? 0));
	return out;
}

function stateBefore(c: Character, slots: AsiSlot[], slotId: string) {
	const scores = baseScores(c);
	const bgFeat = findBackground(c.backgroundId)?.feat;
	const taken: string[] = bgFeat ? [bgFeat.toLowerCase().replace(/[^a-z]+/g, '-')] : [];
	for (const s of slots) {
		if (s.id === slotId) break;
		const ch = c.asi?.[s.id];
		bump(scores, s, ch);
		if (ch?.featId) taken.push(ch.featId);
	}
	return { before: scores, taken };
}

export function validateAsi(c: Character): Issue[] {
	const issues: Issue[] = [];
	const err = (message: string) => issues.push({ level: 'error', field: 'asi', message });
	if (!findClass(c.classId)) return issues;
	const slots = asiSlots(c.classId, c.level);
	const scores = baseScores(c);
	const taken: string[] = [];
	const bgFeat = findBackground(c.backgroundId)?.feat;
	if (bgFeat) taken.push(bgFeat.toLowerCase().replace(/[^a-z]+/g, '-'));
	for (const s of slots) {
		const label = s.kind === 'epic' ? 'Epic Boon' : 'Ability Score Improvement';
		const ch = c.asi?.[s.id];
		if (!ch?.featId) {
			err(`Level ${s.level} ${label}: make a choice.`);
			continue;
		}
		const f = byId.get(ch.featId);
		const why = featBlocker(c, s, ch.featId, scores, taken);
		if (why) {
			err(`Level ${s.level} ${label} (${f?.name ?? ch.featId}): ${why}`);
			continue;
		}
		const opts = featAbilityOptions(c, ch.featId);
		if (f!.id === ASI_FEAT_ID) {
			const a = ch.abilities;
			if (!(a.length === 1 || (a.length === 2 && a[0] !== a[1])))
				err(`Level ${s.level} ${label}: pick +2 to one ability or +1 to two.`);
			else if (pickIncreases(ch).some(([k, n]) => scores[k] + n > 20))
				err(`Level ${s.level} ${label}: an ability cannot exceed 20.`);
		} else if (opts.length) {
			if (!ch.abilities[0] || !opts.includes(ch.abilities[0]))
				err(`Level ${s.level} ${f!.name}: choose the ability to raise by 1.`);
		}
		bump(scores, s, ch);
		taken.push(ch.featId);
	}
	return issues;
}

/** Sensible defaults: primary ability to 20 first, then CON, then the rest of the class priority. */
export function defaultAsi(c: Character): Record<string, AsiChoice> {
	const slots = asiSlots(c.classId, c.level);
	const pri = KITS[c.classId]?.priority ?? ABILITIES.map((a) => a.key);
	const order: AbilityKey[] = [pri[0], 'con', ...pri.filter((k) => k !== pri[0] && k !== 'con')];
	const scores = baseScores(c);
	const out: Record<string, AsiChoice> = {};
	for (const s of slots) {
		if (s.kind === 'epic') {
			const k = order.find((x) => scores[x] < 30) ?? pri[0];
			out[s.id] = { featId: 'boon-of-fate', abilities: [k] };
			scores[k] = Math.min(30, scores[k] + 1);
			continue;
		}
		const first = order.find((k) => scores[k] <= 18);
		if (first) {
			out[s.id] = { featId: ASI_FEAT_ID, abilities: [first] };
			scores[first] += 2;
			continue;
		}
		const room = order.filter((k) => scores[k] < 20).slice(0, 2);
		if (room.length === 2) {
			out[s.id] = { featId: ASI_FEAT_ID, abilities: room };
			room.forEach((k) => scores[k]++);
		} else {
			// Everything near cap: a feat with no ability requirement.
			out[s.id] = { featId: 'durable', abilities: ['con'] };
			scores.con = Math.min(20, scores.con + 1);
		}
	}
	return out;
}

/** Feature lines for the sheet's Features & Traits text. */
export function asiFeatLines(c: Character): string[] {
	const lines: string[] = [];
	for (const s of asiSlots(c.classId, c.level)) {
		const ch = c.asi?.[s.id];
		const f = ch?.featId ? byId.get(ch.featId) : undefined;
		if (!ch || !f) continue;
		const inc = pickIncreases(ch)
			.map(([k, n]) => `${k.toUpperCase()} +${n}`)
			.join(', ');
		const label =
			s.kind === 'epic' ? 'Epic Boon' : f.id === ASI_FEAT_ID ? 'Ability Score Improvement' : 'Feat';
		const body =
			f.id === ASI_FEAT_ID ? inc : [f.name, inc].filter(Boolean).join(' (') + (inc ? ')' : '');
		const sum = f.id === ASI_FEAT_ID ? '' : ` — ${f.benefits.map((b) => b.name).join(', ')}`;
		lines.push(`Level ${s.level} ${label}: ${body}${sum}`);
	}
	return lines;
}
