// Origin: background (tool, equipment, languages), origin feats and species traits.
// Short one-line effect summaries written for this app (no verbatim book text).
// Data: src/lib/data/db/origins.json (built by scripts/build-db.mjs from data/phb2024/**).
import raw from './db/origins.json';
import { SKILLS, STANDARD_LANGUAGES, findBackground, findClass, findSpecies } from './content';
import { FEATS } from './featDb';
import { spellsOfClass } from './spellDb';
import type { Resource } from '../rules/effects';
import type { AbilityKey, Character } from '../types';

// ------------------------------------------------------------------ data
export interface BgGear {
	name: string;
	qty: number;
	weight: number;
	kind: 'artisan' | 'gaming' | 'instrument' | null;
}
export interface BgInfo {
	feat: string;
	featList: string | null;
	tool: { fixed?: string; kind?: 'artisan' | 'gaming' | 'instrument' };
	gearA: BgGear[];
	goldA: number;
	goldB: number;
}
interface RawOrigins {
	backgrounds: Record<string, BgInfo>;
	classGold: Record<string, { A: number; B: number }>;
	tools: { artisan: string[]; gaming: string[]; instrument: string[]; other: string[] };
}
const DB = raw as unknown as RawOrigins;
export const BG_INFO = DB.backgrounds;
export const TOOL_LISTS = DB.tools;
export const CLASS_GOLD = DB.classGold;
export const bgInfo = (id: string): BgInfo | undefined => BG_INFO[id];

export const KIND_LABEL = { artisan: "Artisan's Tools", gaming: 'Gaming Set', instrument: 'Musical Instrument' };

type Who = Pick<Character, 'speciesId' | 'level' | 'choices'> &
	Partial<Pick<Character, 'backgroundId' | 'classId' | 'languages' | 'bgBonus' | 'baseAbilities' | 'classSkills'>>;

const pb = (level: number) => Math.ceil(Math.max(1, level) / 4) + 1;
const picks = (c: Pick<Character, 'choices'>, id: string) => c.choices?.[id] ?? [];
const cap = (s: string) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : s);

// ------------------------------------------------------------------ languages
export const COMMON = 'Common';

/** Languages granted by class features (not chosen from the Standard table). */
export function classLanguages(classId?: string): string[] {
	if (classId === 'rogue') return ["Thieves' Cant"];
	if (classId === 'druid') return ['Druidic'];
	return [];
}

export function knownLanguages(c: Who): string[] {
	return [...new Set([COMMON, ...(c.languages ?? []), ...classLanguages(c.classId)])];
}

const LANG_PREF: Record<string, string[]> = {
	dwarf: ['Dwarvish'],
	elf: ['Elvish'],
	gnome: ['Gnomish'],
	halfling: ['Halfling'],
	orc: ['Orc'],
	dragonborn: ['Draconic'],
	goliath: ['Giant'],
	tiefling: ['Goblin'],
	aasimar: ['Elvish'],
	human: ['Elvish', 'Dwarvish']
};

// ------------------------------------------------------------------ feat instances
export interface FeatInst {
	key: 'bg' | 'human';
	featId: string;
	/** Fixed Magic Initiate list (background), if any. */
	list?: string;
	source: string;
}

export function featInstances(c: Who): FeatInst[] {
	const out: FeatInst[] = [];
	const b = c.backgroundId ? BG_INFO[c.backgroundId] : undefined;
	if (b)
		out.push({
			key: 'bg',
			featId: b.feat,
			list: b.featList ?? undefined,
			source: findBackground(c.backgroundId!)?.name ?? 'Background'
		});
	if (c.speciesId === 'human') {
		const v = picks(c, 'human.versatile')[0];
		if (v) out.push({ key: 'human', featId: v, source: 'Human (Versatile)' });
	}
	return out;
}

const featName = (id: string) => FEATS.find((f) => f.id === id)?.name ?? id;
const MI_LISTS = ['cleric', 'druid', 'wizard'];

/** Magic Initiate list of one instance: fixed by the background or picked. */
const miList = (c: Who, inst: FeatInst) => inst.list ?? picks(c, `origin.${inst.key}.list`)[0] ?? '';

// ------------------------------------------------------------------ choices
export interface OriginChoiceOption {
	id: string;
	label: string;
	group?: string;
}
export interface OriginChoice {
	id: string;
	label: string;
	/** Heading shown in the UI. */
	group: string;
	pick: number;
	options: OriginChoiceOption[];
}

const toolOpt = (n: string, group: string): OriginChoiceOption => ({ id: `tool:${n}`, label: n, group });
const allTools = () => [
	...TOOL_LISTS.artisan,
	...TOOL_LISTS.other,
	...TOOL_LISTS.gaming,
	...TOOL_LISTS.instrument
];

/** The chosen background tool (fixed, or the picked kind). */
export function backgroundTool(c: Who): string | null {
	const b = c.backgroundId ? BG_INFO[c.backgroundId] : undefined;
	if (!b) return null;
	if (b.tool.fixed) return b.tool.fixed;
	return picks(c, 'origin.bg.tool')[0] ?? null;
}

/**
 * Every pending origin choice. `known` = skill ids the character already has (background, class,
 * species picks) so Skilled does not duplicate them.
 */
export function originChoices(c: Who, known: Set<string> = new Set()): OriginChoice[] {
	const out: OriginChoice[] = [];
	const b = c.backgroundId ? BG_INFO[c.backgroundId] : undefined;
	if (b?.tool.kind)
		out.push({
			id: 'origin.bg.tool',
			label: `Tool proficiency: ${KIND_LABEL[b.tool.kind]} (choose one kind)`,
			group: 'Background',
			pick: 1,
			options: TOOL_LISTS[b.tool.kind].map((n) => ({ id: n, label: n }))
		});
	const insts = featInstances(c);
	const bgTool = backgroundTool(c);
	const takenElsewhere = (id: string) =>
		new Set(
			Object.entries(c.choices ?? {})
				.filter(([k]) => /^origin\.(bg|human)\.(skilled|tools|instruments)$/.test(k) && k !== id)
				.flatMap(([, v]) => v)
		);
	for (const inst of insts) {
		const g = `Origin feat: ${featName(inst.featId)} (${inst.source})`;
		const k = `origin.${inst.key}`;
		if (inst.featId === 'skilled') {
			const id = `${k}.skilled`;
			const other = takenElsewhere(id);
			out.push({
				id,
				label: 'Skilled: any 3 skills or tools',
				group: g,
				pick: 3,
				options: [
					...SKILLS.filter((s) => !known.has(s.id) && !other.has(`skill:${s.id}`)).map((s) => ({
						id: `skill:${s.id}`,
						label: s.name,
						group: 'Skills'
					})),
					...allTools()
						.filter((n) => n !== bgTool && !other.has(`tool:${n}`))
						.map((n) => toolOpt(n, 'Tools'))
				]
			});
		} else if (inst.featId === 'crafter') {
			const id = `${k}.tools`;
			const other = takenElsewhere(id);
			out.push({
				id,
				label: "Crafter: 3 Artisan's Tools",
				group: g,
				pick: 3,
				options: TOOL_LISTS.artisan
					.filter((n) => n !== bgTool && !other.has(`tool:${n}`))
					.map((n) => toolOpt(n, "Artisan's Tools"))
			});
		} else if (inst.featId === 'musician') {
			const id = `${k}.instruments`;
			const other = takenElsewhere(id);
			out.push({
				id,
				label: 'Musician: 3 Musical Instruments',
				group: g,
				pick: 3,
				options: TOOL_LISTS.instrument
					.filter((n) => n !== bgTool && !other.has(`tool:${n}`))
					.map((n) => toolOpt(n, 'Musical Instruments'))
			});
		} else if (inst.featId === 'magic-initiate') {
			const list = miList(c, inst);
			const otherInst = insts.find((x) => x !== inst && x.featId === 'magic-initiate');
			const otherList = otherInst ? miList(c, otherInst) : '';
			if (!inst.list)
				out.push({
					id: `${k}.list`,
					label: 'Spell list',
					group: g,
					pick: 1,
					options: MI_LISTS.filter((l) => l !== otherList).map((l) => ({ id: l, label: cap(l) }))
				});
			out.push({
				id: `${k}.ability`,
				label: 'Spellcasting ability',
				group: g,
				pick: 1,
				options: [
					{ id: 'int', label: 'Intelligence' },
					{ id: 'wis', label: 'Wisdom' },
					{ id: 'cha', label: 'Charisma' }
				]
			});
			// a spell the class already picked (e.g. Blessed Warrior) would be a wasted duplicate
			const classPicked = new Set(
				(c as Partial<Character>).spells?.filter((s) => s.from).map((s) => s.name)
			);
			const pool = (lvl: number) =>
				list
					? spellsOfClass(list)
							.filter((s) => s.level === lvl && !classPicked.has(s.name))
							.map((s) => ({ id: s.name, label: s.name }))
					: [];
			out.push({ id: `${k}.cantrips`, label: 'Two cantrips', group: g, pick: 2, options: pool(0) });
			out.push({ id: `${k}.spell`, label: 'One level 1 spell', group: g, pick: 1, options: pool(1) });
		}
	}
	return out;
}

const MI_PREF: Record<string, [string[], string[]]> = {
	cleric: [['Guidance', 'Sacred Flame', 'Thaumaturgy'], ['Cure Wounds', 'Bless', 'Healing Word']],
	druid: [['Druidcraft', 'Guidance', 'Shillelagh'], ['Goodberry', 'Healing Word', 'Cure Wounds']],
	wizard: [['Prestidigitation', 'Light', 'Mage Hand'], ['Shield', 'Magic Missile', 'Find Familiar']]
};

function defaultFor(c: Who, d: OriginChoice, have: string[]): string[] {
	const ids = d.options.map((o) => o.id);
	const need = Math.min(d.pick, ids.length);
	const out = have.filter((x) => ids.includes(x)).slice(0, need);
	const add = (pref: string[]) => {
		for (const p of pref) if (out.length < need && ids.includes(p) && !out.includes(p)) out.push(p);
	};
	const m = /^origin\.(bg|human)\.(cantrips|spell|ability)$/.exec(d.id);
	if (m) {
		const inst = featInstances(c).find((x) => x.key === m[1]);
		const list = inst ? miList(c, inst) : '';
		if (m[2] === 'cantrips') add(MI_PREF[list]?.[0] ?? []);
		if (m[2] === 'spell') add(MI_PREF[list]?.[1] ?? []);
		if (m[2] === 'ability') {
			const a = c.classId ? findClass(c.classId)?.spellAbility : undefined;
			add([a === 'int' || a === 'wis' || a === 'cha' ? a : 'cha']);
		}
	}
	for (const id of ids) if (out.length < need && !out.includes(id)) out.push(id);
	return out;
}

/**
 * Default every missing/invalid origin choice and language pick (idempotent).
 * `keepPartial` (used while the player is picking) leaves an under-quota selection alone,
 * so unchecking a box does not immediately check another one.
 */
export function resolveOrigin(c: Pick<Character, 'choices' | 'languages'> & Who, known: Set<string> = new Set(), { keepPartial = false } = {}): void {
	c.choices ??= {};
	// languages: exactly 2 from the Standard Languages table
	const langs = (c.languages ?? []).filter((l) => STANDARD_LANGUAGES.includes(l));
	const lang = [...new Set(langs)].slice(0, 2);
	for (const p of [...(LANG_PREF[c.speciesId] ?? []), 'Dwarvish', 'Elvish', 'Giant', 'Gnomish', 'Goblin', 'Halfling', 'Orc', 'Draconic', 'Common Sign Language'])
		if (lang.length < 2 && STANDARD_LANGUAGES.includes(p) && !lang.includes(p)) lang.push(p);
	// `origin.languages` marks that the player has picked languages by hand
	c.languages = keepPartial && c.choices['origin.languages'] ? [...new Set(langs)].slice(0, 2) : lang;
	// choices: iterate because Magic Initiate spells depend on the list
	for (let pass = 0; pass < 6; pass++) {
		let changed = false;
		for (const d of originChoices(c, known)) {
			const cur = picks(c, d.id);
			const ids = d.options.map((o) => o.id);
			if (keepPartial && c.choices[d.id] && cur.length <= d.pick && cur.every((x) => ids.includes(x)))
				continue;
			const next = defaultFor(c, d, cur);
			if (next.join('\u0000') !== cur.join('\u0000')) {
				c.choices[d.id] = next;
				changed = true;
			}
		}
		if (!changed) break;
	}
	// drop picks of choices that no longer exist
	const live = new Set(originChoices(c, known).map((d) => d.id));
	for (const k of Object.keys(c.choices))
		if (/^origin\.(bg|human)\./.test(k) && !live.has(k) && k !== 'origin.bg.equip' && k !== 'origin.bg.applied')
			delete c.choices[k];
	if (c.backgroundId && !['A', 'B'].includes(picks(c, 'origin.bg.equip')[0]))
		c.choices['origin.bg.equip'] = ['A'];
}

export function validateOrigin(c: Who, known: Set<string> = new Set()): { level: 'error'; field: string; message: string }[] {
	const out: { level: 'error'; field: string; message: string }[] = [];
	const err = (message: string) => out.push({ level: 'error', field: 'background', message });
	if (!c.backgroundId) return out;
	const langs = c.languages ?? [];
	if (langs.length !== 2 || new Set(langs).size !== 2 || langs.some((l) => !STANDARD_LANGUAGES.includes(l)))
		err('Languages: choose 2 languages from the Standard Languages table (you also know Common).');
	if (!['A', 'B'].includes(picks(c, 'origin.bg.equip')[0]))
		err('Choose the background starting equipment (A or B).');
	for (const d of originChoices(c, known)) {
		const sel = picks(c, d.id);
		const need = Math.min(d.pick, d.options.length);
		const ids = d.options.map((o) => o.id);
		if (sel.length !== need || new Set(sel).size !== sel.length || sel.some((s) => !ids.includes(s)))
			err(`${d.group}: ${d.label} (choose ${need}).`);
	}
	return out;
}

// ------------------------------------------------------------------ feat effects
const FEAT_LINE: Record<string, string> = {
	alert: 'Add your Proficiency Bonus to Initiative; you can swap Initiative with a willing ally.',
	crafter: 'Proficient with 3 Artisan Tools; 20% discount on nonmagical items; Fast Crafting after a Long Rest.',
	healer: 'Battle Medic: use a Healer\'s Kit to heal a creature (spent Hit Die + PB); reroll 1s on healing dice.',
	lucky: 'Luck Points = Proficiency Bonus per Long Rest: Advantage on your d20 Test or Disadvantage on an attack against you.',
	musician: 'Proficient with 3 Musical Instruments; Encouraging Song gives Heroic Inspiration to up to PB allies after a rest.',
	'savage-attacker': 'Once per turn, roll a weapon attack\'s damage dice twice and use either result.',
	skilled: 'Proficient in any 3 skills or tools of your choice.',
	'tavern-brawler': 'Unarmed Strike deals 1d4 + STR Bludgeoning and rerolls 1s; improvised weapon proficiency; shove 5 ft on a hit.',
	tough: 'Hit Point maximum +2 per character level.',
	'magic-initiate': 'Two cantrips and one level 1 spell (free cast once per Long Rest) from a Cleric, Druid or Wizard list.'
};

export interface OriginGrant {
	name: string;
	level: number;
	ability: string | null;
	source: string;
}
export interface OriginFx {
	hpBonus: number;
	initiativeBonus: number;
	/** Skill ids gained from origin feats (Skilled). */
	skills: string[];
	tools: { name: string; from: string }[];
	weapons: string[];
	languages: string[];
	resources: Resource[];
	grants: OriginGrant[];
	notes: string[];
	/** One line per origin feat: name + short effect. */
	featLines: { name: string; text: string; source: string }[];
}

export const originSkillPicks = (c: Pick<Character, 'choices'>): string[] =>
	Object.entries(c.choices ?? {})
		.filter(([k]) => /^origin\.(bg|human)\.skilled$/.test(k))
		.flatMap(([, v]) => v)
		.filter((v) => v.startsWith('skill:'))
		.map((v) => v.slice(6));

export function originEffects(c: Who): OriginFx {
	const fx: OriginFx = {
		hpBonus: 0,
		initiativeBonus: 0,
		skills: [],
		tools: [],
		weapons: [],
		languages: knownLanguages(c),
		resources: [],
		grants: [],
		notes: [],
		featLines: []
	};
	const prof = pb(c.level);
	const bt = backgroundTool(c);
	if (bt) fx.tools.push({ name: bt, from: `Background (${findBackground(c.backgroundId ?? '')?.name ?? ''})` });
	for (const inst of featInstances(c)) {
		const name = featName(inst.featId);
		const k = `origin.${inst.key}`;
		const res = (id: string, label: string, max: number, recharge: Resource['recharge'] = 'long') =>
			fx.resources.push({ id: `${k}.${id}`, label, max, recharge, verified: true });
		let line = FEAT_LINE[inst.featId] ?? '';
		switch (inst.featId) {
			case 'alert':
				fx.initiativeBonus += prof;
				line = `Initiative +${prof} (Proficiency Bonus); swap Initiative with a willing ally.`;
				break;
			case 'tough':
				fx.hpBonus += 2 * c.level;
				line = `Hit Point maximum +${2 * c.level} (2 per character level).`;
				break;
			case 'lucky':
				res('luck', 'Luck Points', prof);
				line = `${prof} Luck Points per Long Rest: Advantage on your d20 Test, or Disadvantage on an attack against you.`;
				break;
			case 'skilled':
				for (const v of picks(c, `${k}.skilled`)) {
					if (v.startsWith('skill:')) fx.skills.push(v.slice(6));
					else fx.tools.push({ name: v.slice(5), from: `${name} (${inst.source})` });
				}
				line = `Proficient in ${picks(c, `${k}.skilled`).map((v) => v.replace(/^(skill|tool):/, '')).join(', ') || 'any 3 skills or tools'}.`;
				break;
			case 'crafter':
			case 'musician': {
				const ids = picks(c, `${k}.${inst.featId === 'crafter' ? 'tools' : 'instruments'}`).map((v) => v.slice(5));
				for (const n of ids) fx.tools.push({ name: n, from: `${name} (${inst.source})` });
				line =
					inst.featId === 'crafter'
						? `Proficient with ${ids.join(', ') || '3 Artisan Tools'}; 20% discount on nonmagical items; Fast Crafting on a Long Rest.`
						: `Proficient with ${ids.join(', ') || '3 Instruments'}; Encouraging Song: Heroic Inspiration for up to ${prof} allies after a Short or Long Rest.`;
				if (inst.featId === 'musician') fx.notes.push(`Musician: Encouraging Song gives Heroic Inspiration to up to ${prof} allies.`);
				if (inst.featId === 'crafter') fx.notes.push('Crafter: 20% discount on nonmagical items; Fast Crafting on a Long Rest.');
				break;
			}
			case 'healer':
				fx.notes.push('Healer: Battle Medic (Healer\'s Kit; heal = Hit Die roll + PB); reroll 1s on healing dice.');
				break;
			case 'savage-attacker':
				fx.notes.push('Savage Attacker: once per turn roll weapon damage dice twice and take either.');
				break;
			case 'tavern-brawler':
				fx.weapons.push('Improvised weapons');
				fx.notes.push('Tavern Brawler: Unarmed Strike 1d4 + STR Bludgeoning, reroll damage 1s, push 5 ft once per turn.');
				break;
			case 'magic-initiate': {
				const list = miList(c, inst);
				const ab = picks(c, `${k}.ability`)[0] ?? null;
				const src = `Magic Initiate (${cap(list) || '?'})`;
				for (const n of picks(c, `${k}.cantrips`)) fx.grants.push({ name: n, level: 0, ability: ab, source: src });
				for (const n of picks(c, `${k}.spell`)) {
					fx.grants.push({ name: n, level: 1, ability: ab, source: src });
					res('spell', `${src}: free cast`, 1);
				}
				line = `${src}: ${[...picks(c, `${k}.cantrips`), ...picks(c, `${k}.spell`)].join(', ') || 'two cantrips + one level 1 spell'}${ab ? ` (${ab.toUpperCase()})` : ''}; the level 1 spell is free once per Long Rest.`;
				break;
			}
		}
		fx.featLines.push({ name, text: line, source: inst.source });
	}
	// species resources
	for (const t of speciesTraitLines(c)) if (t.resource && !t.locked) fx.resources.push(t.resource);
	return fx;
}

// ------------------------------------------------------------------ species traits
export interface TraitLine {
	name: string;
	/** One-line effect. */
	text: string;
	/** Character level the trait starts at (1 if always). */
	level: number;
	/** True when the character is below `level`. */
	locked: boolean;
	resource?: Resource;
}

const DRAGON_DMG: Record<string, string> = {
	black: 'Acid', blue: 'Lightning', brass: 'Fire', bronze: 'Lightning', copper: 'Acid',
	gold: 'Fire', green: 'Poison', red: 'Fire', silver: 'Cold', white: 'Cold'
};
const GIANT: Record<string, [string, string]> = {
	'clouds-jaunt': ["Cloud's Jaunt", 'Bonus Action: teleport up to 30 ft to a space you can see.'],
	'fires-burn': ["Fire's Burn", 'When you hit and deal damage, add 1d10 Fire damage.'],
	'frosts-chill': ["Frost's Chill", 'When you hit and deal damage, add 1d6 Cold damage and cut its Speed by 10 ft.'],
	'hills-tumble': ["Hill's Tumble", 'When you hit a Large or smaller target, knock it Prone.'],
	'stones-endurance': ["Stone's Endurance", 'Reaction when damaged: reduce the damage by 1d12 + CON mod.'],
	'storms-thunder': ["Storm's Thunder", 'Reaction when a creature within 60 ft damages you: it takes 1d8 Thunder damage.']
};
const ELF: Record<string, string> = {
	drow: 'Drow: Darkvision 120 ft, Dancing Lights; Faerie Fire (lvl 3), Darkness (lvl 5).',
	'high-elf': 'High Elf: Prestidigitation (swappable for a Wizard cantrip); Detect Magic (lvl 3), Misty Step (lvl 5).',
	'wood-elf': 'Wood Elf: Speed 35 ft, Druidcraft; Longstrider (lvl 3), Pass without Trace (lvl 5).'
};
const GNOME: Record<string, string> = {
	'forest-gnome': 'Forest Gnome: Minor Illusion; Speak with Animals free PB times per Long Rest.',
	'rock-gnome': 'Rock Gnome: Mending and Prestidigitation; build Tiny clockwork devices.'
};
const TIEFLING: Record<string, string> = {
	abyssal: 'Abyssal: Poison resistance, Poison Spray; Ray of Sickness (lvl 3), Hold Person (lvl 5).',
	chthonic: 'Chthonic: Necrotic resistance, Chill Touch; False Life (lvl 3), Ray of Enfeeblement (lvl 5).',
	infernal: 'Infernal: Fire resistance, Fire Bolt; Hellish Rebuke (lvl 3), Darkness (lvl 5).'
};
const REVELATION: Record<string, string> = {
	'heavenly-wings': 'Heavenly Wings: Fly Speed = your Speed',
	'inner-radiance': 'Inner Radiance: 10 ft light; adjacent foes take PB Radiant each turn',
	'necrotic-shroud': 'Necrotic Shroud: nearby foes CHA save or Frightened'
};
const AB = (c: Who, a: string) => (picks(c, a)[0] ?? '').toUpperCase();

/** Ability modifier used for DCs: final score from base + background (+ASI if the caller passes mods). */
function conMod(c: Who, mods?: Partial<Record<AbilityKey, number>>) {
	if (mods?.con !== undefined) return mods.con;
	const s = Math.min(20, (c.baseAbilities?.con ?? 10) + (c.bgBonus?.con ?? 0));
	return Math.floor((s - 10) / 2);
}

/**
 * Every species trait as a one-line effect, with numbers filled in and uses as `resource`.
 * `mods` (optional) = final ability modifiers from computeDerived.
 */
export function speciesTraitLines(c: Who, mods?: Partial<Record<AbilityKey, number>>): TraitLine[] {
	const sp = c.speciesId;
	const prof = pb(c.level);
	const out: TraitLine[] = [];
	const mk = (
		name: string,
		text: string,
		level = 1,
		res?: { max: number; recharge: Resource['recharge']; shortRegain?: 'one' | 'none' }
	) => {
		const locked = c.level < level;
		const t: TraitLine = { name, text, level, locked };
		if (res)
			t.resource = {
				id: `species.${sp}.${name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
				label: name,
				max: res.max,
				recharge: res.recharge,
				shortRegain: res.shortRegain,
				verified: true
			};
		out.push(t);
	};
	const dv = (n: number) => mk('Darkvision', `See in dim light and darkness within ${n} ft.`);
	switch (sp) {
		case 'aasimar': {
			mk('Celestial Resistance', 'Resistance to Necrotic and Radiant damage.');
			dv(60);
			mk('Healing Hands', `Magic action: touch to heal ${prof}d4 HP. Once per Long Rest.`, 1, { max: 1, recharge: 'long' });
			mk('Light Bearer', 'You know the Light cantrip (CHA).');
			const r = picks(c, 'aasimar.revelation')[0];
			mk(
				'Celestial Revelation',
				`Bonus Action, 1 min, once per Long Rest: +${prof} damage once per turn${r ? `; ${REVELATION[r]}` : ' (pick a form each use)'}.`,
				3,
				{ max: 1, recharge: 'long' }
			);
			break;
		}
		case 'dragonborn': {
			const a = picks(c, 'dragonborn.ancestry')[0] ?? '';
			const dmg = DRAGON_DMG[a] ?? 'chosen type';
			const dice = c.level >= 17 ? 4 : c.level >= 11 ? 3 : c.level >= 5 ? 2 : 1;
			const dc = 8 + conMod(c, mods) + prof;
			mk('Draconic Ancestry', a ? `${cap(a)} dragon: ${dmg} damage.` : 'Pick a dragon kind (sets damage type).');
			mk(
				'Breath Weapon',
				`Replaces one attack: 15 ft cone or 30 ft line, DEX save DC ${dc}, ${dice}d10 ${dmg} (half on save). ${prof} uses per Long Rest.`,
				1,
				{ max: prof, recharge: 'long' }
			);
			mk('Damage Resistance', `Resistance to ${dmg} damage.`);
			dv(60);
			mk('Draconic Flight', 'Bonus Action, 10 min, once per Long Rest: spectral wings give a Fly Speed equal to your Speed.', 5, { max: 1, recharge: 'long' });
			break;
		}
		case 'dwarf':
			dv(120);
			mk('Dwarven Resilience', 'Resistance to Poison damage; Advantage on saves to avoid or end Poisoned.');
			mk('Dwarven Toughness', `+${c.level} Hit Point maximum (+1 per level).`);
			mk('Stonecunning', `Bonus Action, 10 min: Tremorsense 60 ft while on stone. ${prof} uses per Long Rest.`, 1, { max: prof, recharge: 'long' });
			break;
		case 'elf': {
			const l = picks(c, 'elf.lineage')[0] ?? '';
			dv(l === 'drow' ? 120 : 60);
			mk('Elven Lineage', `${ELF[l] ?? 'Pick a lineage.'}${AB(c, 'elf.ability') ? ` Casting ability ${AB(c, 'elf.ability')}.` : ''}`);
			mk('Fey Ancestry', 'Advantage on saves to avoid or end Charmed.');
			const ks = picks(c, 'elf.keen-senses')[0];
			mk('Keen Senses', `Proficiency in ${ks ? cap(ks) : 'Insight, Perception or Survival'}.`);
			mk('Trance', 'No sleep needed and cannot be put to sleep by magic; Long Rest in 4 hours.');
			break;
		}
		case 'gnome': {
			dv(60);
			mk('Gnomish Cunning', 'Advantage on INT, WIS and CHA saving throws.');
			const l = picks(c, 'gnome.lineage')[0] ?? '';
			mk('Gnomish Lineage', `${GNOME[l] ?? 'Pick a lineage.'}${AB(c, 'gnome.ability') ? ` Casting ability ${AB(c, 'gnome.ability')}.` : ''}`);
			if (l === 'forest-gnome')
				out[out.length - 1].resource = {
					id: 'species.gnome.speak-with-animals',
					label: 'Speak with Animals (free casts)',
					max: prof,
					recharge: 'long',
					verified: true
				};
			break;
		}
		case 'goliath': {
			const g = GIANT[picks(c, 'goliath.ancestry')[0] ?? ''];
			mk('Giant Ancestry', g ? `${g[0]}: ${g[1]} ${prof} uses per Long Rest.` : 'Pick a giant boon (PB uses per Long Rest).', 1, { max: prof, recharge: 'long' });
			mk('Large Form', 'Bonus Action, 10 min, once per Long Rest: become Large; Advantage on STR checks, Speed +10 ft.', 5, { max: 1, recharge: 'long' });
			mk('Powerful Build', 'Advantage on checks to escape a grapple; count as one size larger for carrying.');
			break;
		}
		case 'halfling':
			mk('Brave', 'Advantage on saves to avoid or end Frightened.');
			mk('Halfling Nimbleness', 'Move through the space of larger creatures (cannot stop there).');
			mk('Luck', 'When you roll a 1 on a d20 Test, reroll and use the new roll.');
			mk('Naturally Stealthy', 'Hide when obscured only by a creature at least one size larger.');
			break;
		case 'human': {
			mk('Resourceful', 'Gain Heroic Inspiration after every Long Rest.');
			const s = picks(c, 'human.skillful')[0];
			mk('Skillful', `Proficiency in ${s ? s.split('-').map(cap).join(' ') : 'one skill of your choice'}.`);
			const v = picks(c, 'human.versatile')[0];
			mk('Versatile', `Origin feat: ${v ? featName(v) : 'choose one (Skilled recommended)'}.`);
			break;
		}
		case 'orc':
			mk('Adrenaline Rush', `Dash as a Bonus Action and gain ${prof} Temp HP. ${prof} uses per Short or Long Rest.`, 1, { max: prof, recharge: 'short' });
			dv(120);
			mk('Relentless Endurance', 'Drop to 1 HP instead of 0 once per Long Rest.', 1, { max: 1, recharge: 'long' });
			break;
		case 'tiefling': {
			dv(60);
			const l = picks(c, 'tiefling.legacy')[0] ?? '';
			mk('Fiendish Legacy', `${TIEFLING[l] ?? 'Pick a legacy.'}${AB(c, 'tiefling.ability') ? ` Casting ability ${AB(c, 'tiefling.ability')}.` : ''}`);
			mk('Otherworldly Presence', 'You know the Thaumaturgy cantrip.');
			break;
		}
		default:
			break;
	}
	return out;
}

/** Plain lines for the Features box: "Name: effect" (locked traits show their level). */
export const speciesTraitText = (c: Who, mods?: Partial<Record<AbilityKey, number>>): string[] =>
	speciesTraitLines(c, mods).map((t) => `${t.name}${t.locked ? ` (lvl ${t.level})` : ''}: ${t.text}`);

/** Lines for the proficiencies box: tools, languages, weapons from origin. */
export function originProfLines(c: Who): string[] {
	const fx = originEffects(c);
	const lines: string[] = [];
	if (fx.tools.length) lines.push(`Tools: ${[...new Set(fx.tools.map((t) => t.name))].join(', ')}`);
	if (fx.weapons.length) lines.push(`Weapons (origin): ${fx.weapons.join(', ')}`);
	lines.push(`Languages: ${fx.languages.join(', ')}`);
	return lines;
}

export const speciesName = (id: string) => findSpecies(id)?.name ?? id;
