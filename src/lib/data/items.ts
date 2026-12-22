// Item catalog: names, costs, weights, and mechanical stats only (no item text).
import type { AbilityKey } from '../types';

export type ItemCategory = 'weapon' | 'armor' | 'shield' | 'gear' | 'pack' | 'tool' | 'focus';

export interface ItemDef {
	id: string;
	name: string;
	category: ItemCategory;
	cost: number; // in gp
	weight: number; // in lb
	// weapons
	weaponClass?: 'simple' | 'martial';
	ranged?: boolean;
	dice?: string;
	dmgType?: string;
	props?: string[];
	// armor
	ac?: number;
	maxDex?: number | null;
	armorType?: 'light' | 'medium' | 'heavy';
}

const slug = (s: string) =>
	s
		.toLowerCase()
		.replace(/[^a-z0-9]+/g, '-')
		.replace(/^-|-$/g, '');

const W = (
	name: string,
	weaponClass: 'simple' | 'martial',
	ranged: boolean,
	dice: string,
	dmgType: string,
	cost: number,
	weight: number,
	props: string[] = []
): ItemDef => ({
	id: slug(name),
	name,
	category: 'weapon',
	weaponClass,
	ranged,
	dice,
	dmgType,
	cost,
	weight,
	props
});

const A = (
	id: string,
	name: string,
	armorType: 'light' | 'medium' | 'heavy',
	ac: number,
	maxDex: number | null,
	cost: number,
	weight: number
): ItemDef => ({
	id,
	name,
	category: 'armor',
	armorType,
	ac,
	maxDex,
	cost,
	weight
});

const G = (name: string, category: ItemCategory, cost: number, weight: number): ItemDef => ({
	id: slug(name),
	name,
	category,
	cost,
	weight
});

export const ITEMS: ItemDef[] = [
	// Simple melee
	W('Club', 'simple', false, '1d4', 'bludgeoning', 0.1, 2, ['Light']),
	W('Dagger', 'simple', false, '1d4', 'piercing', 2, 1, ['Finesse', 'Light', 'Thrown']),
	W('Greatclub', 'simple', false, '1d8', 'bludgeoning', 0.2, 10, ['Two-Handed']),
	W('Handaxe', 'simple', false, '1d6', 'slashing', 5, 2, ['Light', 'Thrown']),
	W('Javelin', 'simple', false, '1d6', 'piercing', 0.5, 2, ['Thrown']),
	W('Light Hammer', 'simple', false, '1d4', 'bludgeoning', 2, 2, ['Light', 'Thrown']),
	W('Mace', 'simple', false, '1d6', 'bludgeoning', 5, 4),
	W('Quarterstaff', 'simple', false, '1d6', 'bludgeoning', 0.2, 4, ['Versatile']),
	W('Sickle', 'simple', false, '1d4', 'slashing', 1, 2, ['Light']),
	W('Spear', 'simple', false, '1d6', 'piercing', 1, 3, ['Thrown', 'Versatile']),
	// Simple ranged
	W('Dart', 'simple', true, '1d4', 'piercing', 0.05, 0.25, ['Finesse', 'Thrown']),
	W('Light Crossbow', 'simple', true, '1d8', 'piercing', 25, 5, ['Loading', 'Two-Handed']),
	W('Shortbow', 'simple', true, '1d6', 'piercing', 25, 2, ['Two-Handed']),
	W('Sling', 'simple', true, '1d4', 'bludgeoning', 0.1, 0),
	// Martial melee
	W('Battleaxe', 'martial', false, '1d8', 'slashing', 10, 4, ['Versatile']),
	W('Flail', 'martial', false, '1d8', 'bludgeoning', 10, 2),
	W('Glaive', 'martial', false, '1d10', 'slashing', 20, 6, ['Heavy', 'Reach', 'Two-Handed']),
	W('Greataxe', 'martial', false, '1d12', 'slashing', 30, 7, ['Heavy', 'Two-Handed']),
	W('Greatsword', 'martial', false, '2d6', 'slashing', 50, 6, ['Heavy', 'Two-Handed']),
	W('Halberd', 'martial', false, '1d10', 'slashing', 20, 6, ['Heavy', 'Reach', 'Two-Handed']),
	W('Longsword', 'martial', false, '1d8', 'slashing', 15, 3, ['Versatile']),
	W('Maul', 'martial', false, '2d6', 'bludgeoning', 10, 10, ['Heavy', 'Two-Handed']),
	W('Morningstar', 'martial', false, '1d8', 'piercing', 15, 4),
	W('Pike', 'martial', false, '1d10', 'piercing', 5, 18, ['Heavy', 'Reach', 'Two-Handed']),
	W('Rapier', 'martial', false, '1d8', 'piercing', 25, 2, ['Finesse']),
	W('Scimitar', 'martial', false, '1d6', 'slashing', 25, 3, ['Finesse', 'Light']),
	W('Shortsword', 'martial', false, '1d6', 'piercing', 10, 2, ['Finesse', 'Light']),
	W('Trident', 'martial', false, '1d8', 'piercing', 5, 4, ['Thrown', 'Versatile']),
	W('War Pick', 'martial', false, '1d8', 'piercing', 5, 2),
	W('Warhammer', 'martial', false, '1d8', 'bludgeoning', 15, 5, ['Versatile']),
	W('Whip', 'martial', false, '1d4', 'slashing', 2, 3, ['Finesse', 'Reach']),
	// Martial ranged
	W('Blowgun', 'martial', true, '1', 'piercing', 10, 1, ['Loading']),
	W('Hand Crossbow', 'martial', true, '1d6', 'piercing', 75, 3, ['Light', 'Loading']),
	W('Heavy Crossbow', 'martial', true, '1d10', 'piercing', 50, 18, [
		'Heavy',
		'Loading',
		'Two-Handed'
	]),
	W('Longbow', 'martial', true, '1d8', 'piercing', 50, 2, ['Heavy', 'Two-Handed']),
	// Armor
	A('padded', 'Padded Armor', 'light', 11, null, 5, 8),
	A('leather', 'Leather Armor', 'light', 11, null, 10, 10),
	A('studded', 'Studded Leather Armor', 'light', 12, null, 45, 13),
	A('hide', 'Hide Armor', 'medium', 12, 2, 10, 12),
	A('chain-shirt', 'Chain Shirt', 'medium', 13, 2, 50, 20),
	A('scale', 'Scale Mail', 'medium', 14, 2, 50, 45),
	A('breastplate', 'Breastplate', 'medium', 14, 2, 400, 20),
	A('half-plate', 'Half Plate Armor', 'medium', 15, 2, 750, 40),
	A('ring', 'Ring Mail', 'heavy', 14, 0, 30, 40),
	A('chain-mail', 'Chain Mail', 'heavy', 16, 0, 75, 55),
	A('splint', 'Splint Armor', 'heavy', 17, 0, 200, 60),
	A('plate', 'Plate Armor', 'heavy', 18, 0, 1500, 65),
	{ id: 'shield', name: 'Shield', category: 'shield', cost: 10, weight: 6, ac: 2 },
	// Adventuring gear
	G('Arrows (20)', 'gear', 1, 1),
	G('Bolts (20)', 'gear', 1, 1.5),
	G('Backpack', 'gear', 2, 5),
	G('Bedroll', 'gear', 1, 7),
	G('Rope (50 ft.)', 'gear', 1, 5),
	G('Torch', 'gear', 0.01, 1),
	G('Rations (1 day)', 'gear', 0.5, 2),
	G('Waterskin', 'gear', 0.2, 5),
	G('Tinderbox', 'gear', 0.5, 1),
	G('Crowbar', 'gear', 2, 5),
	G('Hooded Lantern', 'gear', 5, 2),
	G('Oil Flask', 'gear', 0.1, 1),
	G("Healer's Kit", 'gear', 5, 3),
	G('Potion of Healing', 'gear', 50, 0.5),
	G('Mess Kit', 'gear', 0.2, 1),
	G('Sack', 'gear', 0.01, 0.5),
	G('Caltrops', 'gear', 1, 2),
	G('Ball Bearings', 'gear', 1, 2),
	// Tools & focuses
	G("Thieves' Tools", 'tool', 25, 1),
	G('Herbalism Kit', 'tool', 5, 3),
	G("Smith's Tools", 'tool', 20, 8),
	G('Lute', 'tool', 35, 2),
	G('Flute', 'tool', 2, 1),
	G('Holy Symbol', 'focus', 5, 1),
	G('Arcane Focus', 'focus', 10, 1),
	G('Druidic Focus', 'focus', 1, 0),
	G('Component Pouch', 'focus', 25, 2),
	G('Spellbook', 'focus', 50, 3),
	// Packs
	G("Burglar's Pack", 'pack', 16, 44),
	G("Dungeoneer's Pack", 'pack', 12, 55),
	G("Entertainer's Pack", 'pack', 40, 38),
	G("Explorer's Pack", 'pack', 10, 55),
	G("Priest's Pack", 'pack', 33, 29),
	G("Scholar's Pack", 'pack', 40, 22)
];

export const ITEM_CATEGORIES: { id: ItemCategory; label: string; icon: string }[] = [
	{ id: 'weapon', label: 'Weapons', icon: '⚔️' },
	{ id: 'armor', label: 'Armor', icon: '🛡️' },
	{ id: 'shield', label: 'Shields', icon: '🔰' },
	{ id: 'gear', label: 'Adventuring gear', icon: '🎒' },
	{ id: 'pack', label: 'Packs', icon: '📦' },
	{ id: 'tool', label: 'Tools', icon: '🔧' },
	{ id: 'focus', label: 'Focuses', icon: '🔮' }
];

export const itemByName = (name: string) => {
	const n = name.toLowerCase().replace(/[’']/g, "'");
	return ITEMS.find(
		(i) =>
			i.name.toLowerCase() === n ||
			i.name.toLowerCase().replace(/ armor$/, '') === n ||
			i.name.toLowerCase() === `${n} armor`
	);
};
export const itemById = (id: string) => ITEMS.find((i) => i.id === id);

export const formatCost = (gp: number) =>
	gp >= 1
		? `${+gp.toFixed(2)} gp`
		: gp >= 0.1
			? `${Math.round(gp * 10)} sp`
			: `${Math.round(gp * 100)} cp`;

export const itemSummary = (i: ItemDef) =>
	i.category === 'weapon'
		? `${i.dice} ${i.dmgType}${i.props?.length ? ' · ' + i.props.join(', ') : ''}`
		: i.category === 'armor'
			? `AC ${i.ac}${i.maxDex === null ? ' + DEX' : i.maxDex ? ' + DEX (max 2)' : ''} · ${i.armorType}`
			: i.category === 'shield'
				? 'AC +2'
				: '';

/** Default attack ability for a weapon. */
export const weaponAbility = (i: ItemDef): AbilityKey =>
	i.ranged || i.props?.includes('Finesse') ? 'dex' : 'str';

/** Starting gold for "Option B" per class (2024 PHB). */
export const STARTING_GOLD: Record<string, number> = {
	barbarian: 75,
	bard: 90,
	cleric: 110,
	druid: 50,
	fighter: 155,
	monk: 50,
	paladin: 150,
	ranger: 150,
	rogue: 100,
	sorcerer: 50,
	warlock: 100,
	wizard: 55
};
