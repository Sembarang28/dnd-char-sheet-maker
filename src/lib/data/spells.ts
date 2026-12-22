// Spell catalog now comes from the extracted 2024 PHB database (see scripts/build-db.mjs).
import { SPELL_DB } from './spellDb';

export interface SpellDef {
	name: string;
	level: number;
	classes: string[];
}

export const SPELLS: SpellDef[] = SPELL_DB.map((s) => ({
	name: s.name,
	level: s.level,
	classes: s.classes
}));
