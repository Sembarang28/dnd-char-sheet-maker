import type { Character, Settings } from './types';

export const SCHEMA_VERSION = 1;

export interface CharacterRepository {
	list(): Character[];
	get(id: string): Character | undefined;
	save(c: Character): void;
	remove(id: string): void;
	clear(): void;
}

const KEY = 'dnd.characters';
const read = <T>(key: string, fallback: T): T => {
	try {
		const raw = localStorage.getItem(key);
		return raw ? (JSON.parse(raw) as T) : fallback;
	} catch {
		return fallback;
	}
};

export class LocalRepository implements CharacterRepository {
	list() {
		return read<Character[]>(KEY, []).map(migrate);
	}
	get(id: string) {
		return this.list().find((c) => c.id === id);
	}
	save(c: Character) {
		const all = this.list().filter((x) => x.id !== c.id);
		localStorage.setItem(KEY, JSON.stringify([...all, c]));
	}
	remove(id: string) {
		localStorage.setItem(KEY, JSON.stringify(this.list().filter((c) => c.id !== id)));
	}
	clear() {
		localStorage.removeItem(KEY);
	}
}

export const loadSettings = (): Settings =>
	read<Settings>('dnd.settings', { activeSources: ['phb2024', 'xge', 'tce'], theme: 'dark', v: 2 });
export const saveSettings = (s: Settings) =>
	localStorage.setItem('dnd.settings', JSON.stringify(s));
export const loadDraft = () => read<Character | null>('dnd.draft', null);
export const saveDraft = (c: Character) => localStorage.setItem('dnd.draft', JSON.stringify(c));
export const clearDraft = () => localStorage.removeItem('dnd.draft');
export const clearAllLocal = () => {
	for (const k of ['dnd.characters', 'dnd.settings', 'dnd.draft']) localStorage.removeItem(k);
};

/** Schema migration; currently only v1. */
export function migrate(c: Character): Character {
	const base = newCharacter();
	return {
		...base,
		...c,
		asi: c.asi ?? {},
		playState: { ...base.playState, ...c.playState },
		schemaVersion: SCHEMA_VERSION
	};
}

export function newCharacter(): Character {
	const now = new Date().toISOString();
	return {
		id: crypto.randomUUID(),
		schemaVersion: SCHEMA_VERSION,
		name: '',
		playerName: '',
		alignment: 'True Neutral',
		ruleset: '2024',
		sourceIds: ['phb2024'],
		level: 1,
		speciesId: '',
		backgroundId: '',
		bgBonus: {},
		asi: {},
		classId: '',
		subclassId: '',
		abilityMethod: 'standard',
		baseAbilities: { str: 15, dex: 14, con: 13, int: 12, wis: 10, cha: 8 },
		classSkills: [],
		expertise: [],
		armorId: 'none',
		shield: false,
		startingMode: '',
		languages: [],
		choices: {},
		equipment: [],
		currency: { cp: 0, sp: 0, ep: 0, gp: 0, pp: 0 },
		spells: [],
		playState: {
			hpCurrent: null,
			hpTemp: 0,
			hitDiceUsed: 0,
			deathSuccesses: 0,
			deathFailures: 0,
			slotsUsed: [],
			resources: {},
			inspiration: false
		},
		notes: '',
		xp: '',
		personality: '',
		ideals: '',
		bonds: '',
		flaws: '',
		features: '',
		attacks: [],
		otherProf: '',
		age: '',
		height: '',
		weight: '',
		eyes: '',
		skin: '',
		hair: '',
		appearance: '',
		backstory: '',
		allies: '',
		symbolName: '',
		extraFeatures: '',
		treasure: '',
		createdAt: now,
		updatedAt: now
	};
}

/** Validate imported JSON structure before it reaches state. */
export function parseImport(text: string): { characters: Character[] } | { error: string } {
	let data: unknown;
	try {
		data = JSON.parse(text);
	} catch {
		return { error: 'The file is not valid JSON.' };
	}
	const obj = data as { schemaVersion?: unknown; characters?: unknown };
	if (!obj || typeof obj !== 'object' || typeof obj.schemaVersion !== 'number')
		return { error: 'schemaVersion not found.' };
	if (obj.schemaVersion > SCHEMA_VERSION)
		return { error: 'The file was created by a newer version of the app.' };
	if (!Array.isArray(obj.characters)) return { error: 'The characters list was not found.' };
	const base = newCharacter();
	const out: Character[] = [];
	for (const raw of obj.characters as Record<string, unknown>[]) {
		if (
			!raw ||
			typeof raw.id !== 'string' ||
			typeof raw.name !== 'string' ||
			typeof raw.level !== 'number' ||
			typeof raw.classId !== 'string'
		)
			return { error: 'A character has an invalid structure.' };
		out.push(
			migrate({
				...base,
				...(raw as unknown as Character),
				playState: { ...base.playState, ...(raw.playState as object) }
			})
		);
	}
	return { characters: out };
}
