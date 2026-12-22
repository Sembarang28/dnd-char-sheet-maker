// Damage types and the Resistance / Vulnerability / Immunity rules, 2024 PHB (Rules Glossary).
export interface DamageTypeDef {
	id: string;
	name: string;
	examples: string;
}

/** "Damage Types" table from the 2024 PHB glossary. */
export const DAMAGE_TYPE_DEFS: DamageTypeDef[] = [
	{ id: 'acid', name: 'Acid', examples: 'Corrosive liquids, digestive enzymes' },
	{ id: 'bludgeoning', name: 'Bludgeoning', examples: 'Blunt objects, constriction, falling' },
	{ id: 'cold', name: 'Cold', examples: 'Freezing water, icy blasts' },
	{ id: 'fire', name: 'Fire', examples: 'Flames, unbearable heat' },
	{ id: 'force', name: 'Force', examples: 'Pure magical energy' },
	{ id: 'lightning', name: 'Lightning', examples: 'Electricity' },
	{ id: 'necrotic', name: 'Necrotic', examples: 'Life-draining energy' },
	{ id: 'piercing', name: 'Piercing', examples: 'Fangs, puncturing objects' },
	{ id: 'poison', name: 'Poison', examples: 'Toxic gas, venom' },
	{ id: 'psychic', name: 'Psychic', examples: 'Mind-rending energy' },
	{ id: 'radiant', name: 'Radiant', examples: 'Holy energy, searing radiation' },
	{ id: 'slashing', name: 'Slashing', examples: 'Claws, cutting objects' },
	{ id: 'thunder', name: 'Thunder', examples: 'Concussive sound' }
];

export const DAMAGE_RULES = {
	intro: 'Attacks and other harmful effects deal different types of damage. Damage types have no rules of their own, but other rules, such as Resistance, rely on the types.',
	resistance: 'Damage of that type is halved against you (round down). Resistance is applied only once to an instance of damage.',
	vulnerability: 'Damage of that type is doubled against you. Vulnerability is applied only once to an instance of damage.',
	immunity: "The damage type or condition doesn't affect you in any way."
};
