// Auto-fill: recommendations to speed up character creation.
// Feature/option names and mechanical numbers only; no rules text.
import {
	BACKGROUNDS,
	CLASSES,
	SKILLS,
	SPECIES,
	standardArrayFor,
	xpForLevel,
	findBackground,
	findClass,
	findSpecies,
	findSubclass
} from './content';
import { spellsOfClass, type SpellRow } from './spellDb';
import {
	autoPickBook,
	autoPickMulti,
	spellPool,
	choiceEffects,
	effectiveExpertise,
	expertiseOptions,
	pendingChoices,
	picked,
	selectedOption,
	skillChoicePicks,
	skillOptions
} from '../rules/choices';
import { featuresUpTo, spellLimits } from './progression';
import { defaultSubclassId, subclassFeatureLines, SUBCLASS_PLACEHOLDERS, subclassRecord } from './subclassDb';
import {
	abilityMod,
	baseSkillProficiencies,
	finalAbilities,
	skillProficiencies,
	spellSlots
} from '../rules/engine';
import { asiFeatLines, asiSlots, defaultAsi } from '../rules/asi';
import type { Character } from '../types';

export { KITS } from './kits';
import { KITS } from './kits';
import { applyStartingKit, syncBackgroundGear } from './equipment';
import { originEffects, originProfLines, originSkillPicks, resolveOrigin, speciesTraitText } from './origins';

export function featuresText(c: Character): string {
	const cls = findClass(c.classId);
	const sp = findSpecies(c.speciesId);
	const bg = findBackground(c.backgroundId);
	const lines: string[] = [];
	if (cls)
		for (const r of featuresUpTo(cls.id, c.level)) {
			// real subclass features replace the generic placeholders (listed below)
			const names = subclassRecord(c.subclassId) ? r.names.filter((n) => !SUBCLASS_PLACEHOLDERS.includes(n)) : r.names;
			if (names.length) lines.push(`${cls.name} ${r.level}: ${names.join(', ')}`);
		}
	const sub = findSubclass(c.subclassId);
	if (sub && c.level >= sub.level) lines.push(`Subclass: ${sub.name}`, ...subclassFeatureLines(sub.id, c.level));
	if (sp) lines.push(...speciesTraitText(c).map((t) => `${sp.name} — ${t}`));
	const fx = choiceEffects(c);
	if (sp) {
		if (fx.resistances.length) lines.push(`Resistances: ${fx.resistances.join(', ')} damage`);
		for (const n of fx.notes) lines.push(n);
		for (const g of fx.grants)
			lines.push(`${g.name} (${g.level === 0 ? 'cantrip' : `level ${g.level}`}) — ${g.source}${g.ability ? `, ${g.ability.toUpperCase()}` : ''}`);
	}
	if (bg) for (const f of originEffects(c).featLines) lines.push(`Origin feat — ${f.name} (${f.source}): ${f.text}`);
	lines.push(...asiFeatLines(c));
	return lines.join('\n');
}

export function otherProfText(c: Character): string {
	const k = KITS[c.classId];
	if (!k) return '';
	const grants = choiceEffects(c);
	const extra = grants.proficiencies.map((p) => `${p.from} → ${p.value}`);
	return [
		`Armor: ${k.armorProf}`,
		`Weapons: ${k.weaponProf}`,
		k.toolProf ? `Tools: ${k.toolProf}` : '',
		...originProfLines(c).filter((l) => !l.startsWith('Languages')),
		`Languages: ${originEffects(c).languages.join(', ')}`,
		...extra,
		...grants.notes
	]
		.filter(Boolean)
		.join('\n');
}

export function recommendedSpells(c: Character) {
	const k = KITS[c.classId];
	const cls = findClass(c.classId);
	if (!k || !cls || cls.caster === 'none') return [];
	const slots = spellSlots(c.classId, c.level);
	const maxLv = slots.pact ? slots.pact.level : slots.slots.length;
	const fx = choiceEffects(c);
	const limits = spellLimits(
		c.classId,
		c.level,
		cls.spellAbility ? abilityMod(finalAbilities(c)[cls.spellAbility]) : 0
	);
	const bonus = fx.extraCantrips
		.filter((e) => e.list === cls.id)
		.reduce((n, e) => n + e.count, 0);
	const cantrips = limits.cantrips + bonus;
	// Magical Secrets picks take the place of prepared spells; Wizards prepare from their spellbook.
	const prepared = Math.max(0, limits.prepared - fx.preparedReserved);
	const held = new Set(c.spells.filter((sp) => sp.from).map((sp) => sp.name));
	const book = new Set(fx.spellbook);
	// Only spells that are on this class's list in the 2024 PHB data.
	const pool = spellsOfClass(cls.id).filter(
		(s) => !held.has(s.name) && (s.level === 0 || book.size === 0 || book.has(s.name))
	);
	const byName = new Map(pool.map((s) => [s.name, s]));
	const want = (names: string[]) =>
		names.map((n) => byName.get(n)).filter((s): s is SpellRow => !!s);
	const take = (picked: SpellRow[], extra: SpellRow[], n: number) => {
		const out: SpellRow[] = [];
		for (const s of [...picked, ...extra]) if (!out.includes(s) && out.length < n) out.push(s);
		return out;
	};
	const poolByLevel = (pred: (s: SpellRow) => boolean) =>
		pool.filter(pred).sort((a, b) => a.level - b.level || a.name.localeCompare(b.name));
	const cs = take(
		want(k.cantrips ?? []).filter((s) => s.level === 0),
		poolByLevel((s) => s.level === 0),
		cantrips
	);
	// Spread the prepared spells over spell levels in proportion to the slots at each level
	// (warlock: split between its highest two pact levels).
	const weights: number[] = slots.pact
		? Array.from({ length: maxLv }, (_, i) => (i + 1 >= maxLv - 1 ? 1 : 0))
		: slots.slots.slice();
	const totalW = weights.reduce((a, b) => a + b, 0) || 1;
	const raw = weights.map((w) => (w / totalW) * prepared);
	const alloc = raw.map(Math.floor);
	let left = prepared - alloc.reduce((a, b) => a + b, 0);
	raw
		.map((r, i) => [r - Math.floor(r), i] as const)
		.sort((a, b) => b[0] - a[0])
		.forEach(([, i]) => {
			if (left > 0 && weights[i] > 0) {
				alloc[i]++;
				left--;
			}
		});
	const ss: SpellRow[] = [];
	alloc.forEach((n, i) => {
		const lv = i + 1;
		ss.push(
			...take(
				want(k.spells ?? []).filter((x) => x.level === lv),
				poolByLevel((x) => x.level === lv),
				n
			)
		);
	});
	return [...cs, ...ss].map((s) => ({
		id: crypto.randomUUID(),
		name: s.name,
		level: s.level,
		prepared: true,
		notes: ''
	}));
}

const DEFAULT_OPTION: Record<string, string> = {
	'paladin.fighting-style': 'Blessed Warrior',
	'ranger.fighting-style': 'Druidic Warrior',
	'fighter.fighting-style': 'Defense',
	'human.versatile': 'Skilled'
};
const ANY_LIST_PREFER = ['Guidance', 'Resistance', 'Mending', 'Detect Magic', 'Comprehend Languages', 'Speak with Animals', 'Alarm', 'Identify'];
const EXPERTISE_PREF = [
	'stealth',
	'sleight-of-hand',
	'perception',
	'persuasion',
	'arcana',
	'investigation',
	'athletics',
	'insight'
];

/** Resolve every pending class choice with a sensible default (only fills what is missing). */
export function resolveChoices(c: Character): void {
	c.choices ??= {};
	// Species picks first (class skills are already chosen), so expertise sees every proficiency.
	resolveOrigin(c, new Set([...baseSkillProficiencies(c), ...skillChoicePicks(c)])); // origin feats / languages
	const known = new Set([...baseSkillProficiencies(c), ...originSkillPicks(c)]);
	for (const d of pendingChoices(c).filter((x) => x.kind === 'skill')) {
		const opts = skillOptions(c, d, known);
		const need = Math.min(d.pick, opts.length);
		const cur = picked(c, d.id).filter((x) => opts.includes(x));
		c.choices[d.id] = cur.length === need ? cur : opts.slice(0, need);
	}
	const proficient = skillProficiencies(c);
	// two passes: choices that depend on another choice (`when`, e.g. Lessons of the First Ones) appear after the first
	for (const d of [...pendingChoices(c), ...pendingChoices(c).filter((x) => x.when)]) {
		if (d.kind === 'multi') {
			c.choices[d.id] = autoPickMulti(c, d);
		} else if (d.kind === 'spells') {
			if (d.spells?.store === 'choices')
				c.choices[d.id] = autoPickBook(c, d, KITS[c.classId]?.spells ?? []);
		} else if (d.kind === 'option') {
			if (!selectedOption(c, d)) {
				let pref = d.options.find((o) => o.label === DEFAULT_OPTION[d.id]) ?? d.options[0];
				if (d.id.endsWith('.ability')) {
					const a = findClass(c.classId)?.spellAbility;
					pref = d.options.find((o) => o.id === (a === 'int' || a === 'wis' || a === 'cha' ? a : 'cha')) ?? pref;
				}
				c.choices[d.id] = [pref.id];
			}
		} else if (d.kind === 'skill') {
			continue;
		} else {
			const opts = expertiseOptions(c, d, proficient).sort((a, b) => {
				const ia = EXPERTISE_PREF.indexOf(a);
				const ib = EXPERTISE_PREF.indexOf(b);
				return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib);
			});
			const need = Math.min(d.pick, opts.length);
			const cur = picked(c, d.id).filter((x) => opts.includes(x));
			c.choices[d.id] = cur.length === need ? cur : opts.slice(0, need);
		}
	}
	// Spells granted by choices (Blessed Warrior, Druidic Warrior, ...)
	const picks = choiceEffects(c).spellPicks;
	c.spells = c.spells.filter((sp) => !sp.from || picks.some((p) => p.choiceId === sp.from));
	for (const p of picks) {
		const have = c.spells.filter((sp) => sp.from === p.choiceId);
		if (have.length >= p.count) continue;
		const any = p.lists.includes('any');
		const prefer = [
			...(p.prefer ?? []),
			...(any ? ANY_LIST_PREFER : (KITS[p.list]?.cantrips ?? []))
		];
		const own = new Set(spellsOfClass(c.classId).map((sp) => sp.name));
		const rank = (n: string) => {
			const i = prefer.indexOf(n);
			return i < 0 ? 99 : i;
		};
		const granted = new Set(choiceEffects(c).grants.map((g) => g.name.toLowerCase()));
		const pool = spellPool(p, c.sourceIds)
			.filter(
				(sp) => !granted.has(sp.name.toLowerCase()) && !c.spells.some((x) => x.name === sp.name)
			)
			.sort(
				(a, b) =>
					// 'any list' picks (Pact of the Tome) avoid the Warlock's own list so recommended spells stay free
					(any ? +own.has(a.name) - +own.has(b.name) : 0) ||
					rank(a.name) - rank(b.name) ||
					b.level - a.level ||
					a.name.localeCompare(b.name)
			);
		for (const sp of pool.slice(0, p.count - have.length))
			c.spells.push({
				id: crypto.randomUUID(),
				name: sp.name,
				level: sp.level,
				prepared: true,
				notes: '',
				from: p.choiceId
			});
	}
	resolveOrigin(c, new Set([...baseSkillProficiencies(c), ...skillChoicePicks(c)]));
	syncBackgroundGear(c);
	c.expertise = c.expertise.filter((x) => !effectiveExpertise({ ...c, expertise: [] }).includes(x));
}

export interface AutoOptions {
	/** true = overwrite everything; false = fill only empty fields */
	overwrite: boolean;
}

/** Fill a character from the chosen species/background/class. */
export function autofill(src: Character, { overwrite }: AutoOptions): Character {
	const c: Character = structuredClone(src);
	const cls = findClass(c.classId);
	const bg = findBackground(c.backgroundId);
	const kit = KITS[c.classId];
	if (overwrite) {
		// Reset class choices only: species choices belong to the player's Species step and must survive Auto-fill.
		c.choices = Object.fromEntries(
			Object.entries(c.choices ?? {}).filter(([k]) => c.speciesId && k.startsWith(c.speciesId + '.'))
		);
		c.spells = c.spells.filter((sp) => !sp.from);
	}

	if (cls && kit) {
		if (overwrite) {
			// abilities: the book's "Standard Array by Class" table
			c.abilityMethod = 'standard';
			const rec = standardArrayFor(c.classId);
			if (rec) c.baseAbilities = rec;
			else {
				const arr = [15, 14, 13, 12, 10, 8];
				kit.priority.forEach((key, i) => (c.baseAbilities[key] = arr[i]));
			}
		}
		if (bg && (overwrite || Object.keys(c.bgBonus).length === 0)) {
			const order = [...bg.abilities].sort(
				(a, b) => kit.priority.indexOf(a) - kit.priority.indexOf(b)
			);
			c.bgBonus = { [order[0]]: 2, [order[1]]: 1 };
		}
		if (overwrite || c.classSkills.length === 0) {
			const taken = new Set<string>(bg?.skills ?? []);
			const opts = cls.skillOptions === 'any' ? SKILLS.map((s) => s.id) : cls.skillOptions;
			const ranked = SKILLS.filter((s) => opts.includes(s.id) && !taken.has(s.id)).sort(
				(a, b) => kit.priority.indexOf(a.ability) - kit.priority.indexOf(b.ability)
			);
			c.classSkills = ranked.slice(0, cls.skillChoices).map((s) => s.id);
		}
		// ASI / Epic Boon picks (after abilities + background bonus are final)
		const slots = asiSlots(c.classId, c.level);
		if (overwrite || slots.some((sl) => !c.asi?.[sl.id]?.featId))
			c.asi = overwrite ? defaultAsi(c) : { ...defaultAsi(c), ...Object.fromEntries(Object.entries(c.asi ?? {}).filter(([, v]) => v.featId)) };
		if (overwrite || (c.equipment.length === 0 && c.startingMode !== 'gold')) applyStartingKit(c);
		c.subclassId = defaultSubclassId(c) || c.subclassId; // before choices: Circle of the Land needs its land type
		resolveChoices(c);
		if (overwrite || c.spells.filter((sp) => !sp.from).length === 0) {
			const rec = recommendedSpells(c);
			if (rec.length) c.spells = [...c.spells.filter((sp) => sp.from), ...rec];
		}
		if (overwrite || !c.otherProf) c.otherProf = otherProfText(c);
	}
	if (overwrite || !c.xp) c.xp = String(xpForLevel(c.level));
	if (cls && !c.subclassId) c.subclassId = defaultSubclassId(c);
	if (overwrite || !c.features) c.features = featuresText(c);
	return c;
}

const NAMES = [
	'Aldric',
	'Brienne',
	'Caelum',
	'Daria',
	'Eldon',
	'Fenna',
	'Garrick',
	'Hesper',
	'Ilyana',
	'Joren',
	'Kaela',
	'Lorcan',
	'Mirela',
	'Nerys',
	'Orin',
	'Petra',
	'Quill',
	'Rowan',
	'Sela',
	'Thorne'
];
const pick = <T>(a: T[]) => a[Math.floor(Math.random() * a.length)];

/** Pick a random species/background/class, then auto-fill everything. */
export function randomCharacter(src: Character): Character {
	const active = src.sourceIds;
	const c: Character = structuredClone(src);
	c.name ||= `${pick(NAMES)} ${pick(NAMES)}`;
	c.speciesId = pick(SPECIES.filter((s) => active.includes(s.sourceId))).id;
	c.backgroundId = pick(BACKGROUNDS.filter((s) => active.includes(s.sourceId))).id;
	c.classId = pick(CLASSES.filter((s) => active.includes(s.sourceId))).id;
	c.subclassId = '';
	c.classSkills = [];
	c.bgBonus = {};
	c.asi = {};
	return autofill(c, { overwrite: true });
}
