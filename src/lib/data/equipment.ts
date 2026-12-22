import {
	ITEMS,
	STARTING_GOLD,
	itemById,
	itemByName,
	itemSummary,
	weaponAbility,
	type ItemDef
} from './items';
import { KITS } from './kits';
import { BG_INFO, CLASS_GOLD, backgroundTool, featInstances } from './origins';
import type { Character, InventoryItem } from '../types';

const classProfs = (c: Character) => {
	const k = KITS[c.classId];
	return {
		simple: !!k?.weaponProf.includes('Simple'),
		martial: !!k?.weaponProf.includes('Martial')
	};
};

const hasAttack = (c: Character, name: string) =>
	c.attacks.some((a) => a.name.toLowerCase() === name.toLowerCase());

function addAttackFor(c: Character, item: ItemDef) {
	if (item.category !== 'weapon' || hasAttack(c, item.name)) return;
	const p = classProfs(c);
	c.attacks.push({
		id: crypto.randomUUID(),
		name: item.name,
		ability: weaponAbility(item),
		proficient: item.weaponClass === 'martial' ? p.martial : p.simple,
		dice: item.dice ?? '',
		dmgType: item.dmgType ?? '',
		bonus: '',
		damage: ''
	});
}

/** Add one unit of a catalog item to the character, wiring up attacks and armor. */
export function addItem(c: Character, item: ItemDef, { spendGold = false } = {}): boolean {
	if (spendGold) {
		if (c.currency.gp + 1e-9 < item.cost) return false;
		c.currency.gp = Math.round((c.currency.gp - item.cost) * 100) / 100;
	}
	const existing = c.equipment.find((e) => e.itemId === item.id);
	if (existing) existing.quantity += 1;
	else
		c.equipment.push({
			id: crypto.randomUUID(),
			itemId: item.id,
			name: item.name,
			quantity: 1,
			weight: item.weight,
			notes: itemSummary(item),
			equipped:
				item.category === 'weapon' || item.category === 'armor' || item.category === 'shield'
		} satisfies InventoryItem);
	if (item.category === 'armor') c.armorId = item.id;
	if (item.category === 'shield') c.shield = true;
	addAttackFor(c, item);
	return true;
}

/** Remove one unit; refund gold when `refund` is set. Cleans up linked attack/armor. */
export function removeItem(c: Character, item: ItemDef, { refund = false } = {}) {
	const i = c.equipment.findIndex((e) => e.itemId === item.id);
	if (i < 0) return;
	if (refund) c.currency.gp = Math.round((c.currency.gp + item.cost) * 100) / 100;
	if (c.equipment[i].quantity > 1) {
		c.equipment[i].quantity -= 1;
		return;
	}
	c.equipment.splice(i, 1);
	if (item.category === 'armor' && c.armorId === item.id) c.armorId = 'none';
	if (item.category === 'shield') c.shield = false;
	if (item.category === 'weapon') c.attacks = c.attacks.filter((a) => a.name !== item.name);
}

function clearGear(c: Character) {
	c.equipment = [];
	c.attacks = [];
	c.armorId = 'none';
	c.shield = false;
}

/** Option A: the class starting kit. */
export function applyStartingKit(c: Character): void {
	const k = KITS[c.classId];
	clearGear(c);
	c.startingMode = 'kit';
	c.currency.gp = CLASS_GOLD[c.classId]?.A ?? 10;
	delete c.choices?.['origin.bg.applied'];
	if (!k) {
		syncBackgroundGear(c);
		return;
	}
	for (const [name, qty, weight] of k.gear) {
		const def = itemByName(name);
		if (def) {
			for (let n = 0; n < qty; n++) addItem(c, def);
		} else
			c.equipment.push({
				id: crypto.randomUUID(),
				name,
				quantity: qty,
				weight,
				notes: '',
				equipped: false
			});
	}
	// Unarmed Strike and attacks that are not catalog weapons
	for (const [name, ability, dice, dmgType] of k.attacks)
		if (!hasAttack(c, name))
			c.attacks.push({
				id: crypto.randomUUID(),
				name,
				ability,
				proficient: true,
				dice,
				dmgType,
				bonus: '',
				damage: ''
			});
	syncBackgroundGear(c);
}

/** Option B: starting gold; buy items from the catalog. */
export function applyStartingGold(c: Character): void {
	clearGear(c);
	c.startingMode = 'gold';
	c.currency = { cp: 0, sp: 0, ep: 0, gp: STARTING_GOLD[c.classId] ?? 50, pp: 0 };
	delete c.choices?.['origin.bg.applied'];
	syncBackgroundGear(c);
}

/**
 * Background starting equipment: Option A (items + gold) or Option B (50 gp), chosen in
 * `choices['origin.bg.equip']`. Independent of the class kit/gold choice; idempotent.
 * Items carry `source: 'background'`; the applied state lives in `choices['origin.bg.applied']`
 * as [signature, goldGranted].
 */
export function syncBackgroundGear(c: Character): void {
	c.choices ??= {};
	const opt = c.choices['origin.bg.equip']?.[0];
	const b = BG_INFO[c.backgroundId];
	if (!b || (opt !== 'A' && opt !== 'B')) return;
	// Tavern Brawler: Unarmed Strike d4 row (attack-row note)
	const TB = 'Unarmed Strike (Tavern Brawler)';
	const hasTB = featInstances(c).some((f) => f.featId === 'tavern-brawler');
	if (hasTB && !hasAttack(c, TB))
		c.attacks.push({
			id: crypto.randomUUID(),
			name: TB,
			ability: 'str',
			proficient: true,
			dice: '1d4',
			dmgType: 'bludgeoning',
			bonus: '',
			damage: ''
		});
	if (!hasTB) c.attacks = c.attacks.filter((a) => a.name !== TB);
	const tool = backgroundTool(c) ?? '';
	const sig = `${c.backgroundId}|${opt}|${tool}`;
	const applied = c.choices['origin.bg.applied'];
	if (applied?.[0] === sig) return;
	// revoke the previous grant
	if (applied) {
		const gold = Number(applied[1]) || 0;
		c.currency.gp = Math.max(0, Math.round((c.currency.gp - gold) * 100) / 100);
		const gone = c.equipment.filter((e) => e.source === 'background');
		c.equipment = c.equipment.filter((e) => e.source !== 'background');
		for (const e of gone)
			if (!c.equipment.some((x) => x.name === e.name))
				c.attacks = c.attacks.filter((a) => a.name !== e.name);
	}
	const gold = opt === 'A' ? b.goldA : b.goldB;
	if (opt === 'A')
		for (const g of b.gearA) {
			const kindTool = g.kind === 'artisan' || g.kind === 'gaming' || g.kind === 'instrument' ? tool : '';
			const name = kindTool || g.name;
			const def = itemByName(name);
			c.equipment.push({
				id: crypto.randomUUID(),
				itemId: def?.id,
				name,
				quantity: g.qty,
				weight: def?.weight ?? g.weight,
				notes: def ? itemSummary(def) : '',
				equipped: def?.category === 'weapon',
				source: 'background'
			});
			if (def) addAttackFor(c, def);
		}
	c.currency.gp = Math.round((c.currency.gp + gold) * 100) / 100;
	c.choices['origin.bg.applied'] = [sig, String(gold)];
}

export const kitItems = (classId: string) =>
	(KITS[classId]?.gear ?? []).map(([name, qty]) => ({ name, qty, def: itemByName(name) }));

export { ITEMS, itemById };
