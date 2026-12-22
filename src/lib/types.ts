export type AbilityKey = 'str' | 'dex' | 'con' | 'int' | 'wis' | 'cha';
export type Ruleset = '2024' | '2014';
export type AbilityScores = Record<AbilityKey, number>;
export type AbilityMethod = 'standard' | 'pointbuy' | 'manual' | 'roll';

export interface Source {
	id: string;
	name: string;
	ruleset: Ruleset;
	version: string;
	license: string;
}

export interface Species {
	id: string;
	name: string;
	sourceId: string;
	size: string;
	speed: number;
	summary: string;
}

export interface Background {
	id: string;
	name: string;
	sourceId: string;
	abilities: [AbilityKey, AbilityKey, AbilityKey];
	skills: [string, string];
	feat: string;
}

export interface ClassDef {
	id: string;
	name: string;
	sourceId: string;
	hitDie: number;
	saves: [AbilityKey, AbilityKey];
	skillChoices: number;
	skillOptions: string[] | 'any';
	caster: 'none' | 'full' | 'half' | 'pact';
	spellAbility?: AbilityKey;
}

export interface Subclass {
	id: string;
	name: string;
	classId: string;
	sourceId: string;
	level: number;
	summary?: string;
	features?: { level: number; name: string }[];
}

export interface Skill {
	id: string;
	name: string;
	ability: AbilityKey;
}

export interface InventoryItem {
	id: string;
	name: string;
	quantity: number;
	weight: number;
	notes: string;
	equipped: boolean;
	itemId?: string;
	/** 'background' = granted by the background's starting equipment (see data/origins.ts). */
	source?: string;
}

export interface SpellEntry {
	/** Set when granted by a class choice (e.g. 'paladin.fighting-style'). */
	from?: string;
	id: string;
	name: string;
	level: number;
	prepared: boolean;
	notes: string;
}

export interface Attack {
	id: string;
	name: string;
	/** Jika `ability` terisi, bonus & damage dihitung otomatis dari dice + modifier. */
	ability: AbilityKey | '';
	proficient: boolean;
	dice: string;
	dmgType: string;
	/** Dipakai bila ability kosong (input manual). */
	bonus: string;
	damage: string;
}

export interface PlayState {
	hpCurrent: number | null; // null = follow max
	hpTemp: number;
	hitDiceUsed: number;
	deathSuccesses: number;
	deathFailures: number;
	slotsUsed: number[];
	/** Used counters of use-limited class features, keyed by resource id (rules/effects.ts). */
	resources?: Record<string, number>;
	inspiration: boolean;
}

/** One Ability Score Improvement / Epic Boon slot pick (see rules/asi.ts). */
export interface AsiChoice {
	/** Feat id: 'ability-score-improvement', a General feat, or an Epic Boon. '' = undecided. */
	featId: string;
	/** Abilities raised: ASI = 1 (+2) or 2 (+1 each); other feats = 0 or 1 (+1). */
	abilities: AbilityKey[];
}

export interface Character {
	id: string;
	schemaVersion: number;
	name: string;
	playerName: string;
	alignment: string;
	ruleset: Ruleset;
	sourceIds: string[];
	level: number;
	speciesId: string;
	backgroundId: string;
	bgBonus: Partial<AbilityScores>;
	/** ASI / Epic Boon picks keyed by slot id ('lvl4'); only slots reachable at `level` count. */
	asi: Record<string, AsiChoice>;
	classId: string;
	subclassId: string;
	abilityMethod: AbilityMethod;
	baseAbilities: AbilityScores;
	classSkills: string[];
	expertise: string[];
	armorId: string;
	shield: boolean;
	startingMode: 'kit' | 'gold' | '';
	/** Chosen Standard Languages (Common is implicit; class languages are derived). */
	languages: string[];
	/** Class choices keyed by choice id (see data/RULES-DSL.md). */
	choices: Record<string, string[]>;
	equipment: InventoryItem[];
	currency: { cp: number; sp: number; ep: number; gp: number; pp: number };
	spells: SpellEntry[];
	playState: PlayState;
	notes: string;
	xp: string;
	personality: string;
	ideals: string;
	bonds: string;
	flaws: string;
	features: string;
	attacks: Attack[];
	otherProf: string;
	age: string;
	height: string;
	weight: string;
	eyes: string;
	skin: string;
	hair: string;
	appearance: string;
	backstory: string;
	allies: string;
	symbolName: string;
	extraFeatures: string;
	treasure: string;
	createdAt: string;
	updatedAt: string;
}

export interface Issue {
	level: 'error' | 'warning';
	field: string;
	message: string;
}

export interface Settings {
	activeSources: string[];
	theme: 'light' | 'dark';
	v?: number;
}

export type FeatureRef = { classId: string; name: string; level: number } | null;
