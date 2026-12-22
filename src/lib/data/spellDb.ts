import raw from './db/spells-xphb.json';
import extraRaw from './db/spells-extra.json';

export interface SpellRow {
	id: string;
	sourceId: string;
	name: string;
	level: number;
	school: string;
	time: string;
	range: string;
	duration: string;
	components: string;
	material: string | null;
	concentration: boolean;
	ritual: boolean;
	classes: string[];
	damage: { dice: string; type: string }[];
	heal: string | null;
	save: string[] | null;
	upcast: boolean;
	desc: string;
}

const main = (raw as { spells: Omit<SpellRow, 'sourceId'>[] }).spells.map((s) => ({
	...s,
	sourceId: 'phb2024'
}));
type Extra = {
	id: string;
	name: string;
	sourceId: string;
	level: number;
	school: string;
	classes: string[];
	concentration: boolean;
	ritual: boolean;
	desc: string;
};
const extra: SpellRow[] = (extraRaw as { spells: Extra[] }).spells.map((s) => ({
	...s,
	time: '—',
	range: '—',
	duration: '—',
	components: '',
	material: null,
	damage: [],
	heal: null,
	save: null,
	upcast: false
}));
// A spell reprinted in the 2024 PHB (e.g. Mind Sliver) keeps its full 2024 entry; the bare TCE table row is dropped.
const mainNames = new Set(main.map((m) => m.name.toLowerCase()));
export const SPELL_DB: SpellRow[] = [...main, ...extra.filter((e) => !mainNames.has(e.name.toLowerCase()))];
const byName = new Map(SPELL_DB.map((s) => [s.name.toLowerCase(), s]));

export const findSpell = (name: string) => byName.get(name.toLowerCase());
export const spellsOfClass = (classId: string) =>
	SPELL_DB.filter((s) => s.classes.includes(classId));

/** Short roll summary: damage dice/type, healing, and saving throw. */
export function rollChips(s: SpellRow): string[] {
	const chips: string[] = [];
	for (const d of s.damage) chips.push(`${d.dice} ${d.type}`);
	if (s.heal) chips.push(`${s.heal} healing`);
	if (s.save?.length) chips.push(`${s.save.map((a) => a.toUpperCase()).join('/')} save`);
	return chips;
}

export const SPELL_SCHOOLS = [
	'Abjuration',
	'Conjuration',
	'Divination',
	'Enchantment',
	'Evocation',
	'Illusion',
	'Necromancy',
	'Transmutation'
];
export const DAMAGE_TYPES = [
	'Acid',
	'Bludgeoning',
	'Cold',
	'Fire',
	'Force',
	'Lightning',
	'Necrotic',
	'Piercing',
	'Poison',
	'Psychic',
	'Radiant',
	'Slashing',
	'Thunder'
];
