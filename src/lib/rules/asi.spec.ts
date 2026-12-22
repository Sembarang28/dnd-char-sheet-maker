import { describe, expect, it } from 'vitest';
import { newCharacter } from '../storage';
import { CLASSES, BACKGROUNDS, SPECIES } from '../data/content';
import { autofill, randomCharacter } from '../data/autofill';
import { applyAsi, asiSlots, defaultAsi, slotOptions, validateAsi } from './asi';
import { computeDerived, finalAbilities, validateCharacter } from './engine';
import type { Character } from '../types';

const base = (classId = 'fighter', level = 20): Character => ({
	...newCharacter(),
	name: 'T',
	speciesId: 'human',
	backgroundId: 'soldier',
	classId,
	level,
	baseAbilities: { str: 15, dex: 14, con: 13, int: 12, wis: 10, cha: 8 },
	bgBonus: { str: 2, con: 1 }
});

describe('asi slots', () => {
	it('matches class tables', () => {
		const ids = (c: string, l = 20) => asiSlots(c, l).map((s) => s.id);
		expect(ids('wizard')).toEqual(['lvl4', 'lvl8', 'lvl12', 'lvl16', 'lvl19']);
		expect(ids('fighter')).toEqual(['lvl4', 'lvl6', 'lvl8', 'lvl12', 'lvl14', 'lvl16', 'lvl19']);
		expect(ids('rogue')).toEqual(['lvl4', 'lvl8', 'lvl10', 'lvl12', 'lvl16', 'lvl19']);
		expect(ids('wizard', 3)).toEqual([]);
		expect(asiSlots('wizard', 19).at(-1)?.kind).toBe('epic');
	});
});

describe('asi apply', () => {
	it('+2, +1/+1, cap 20, epic cap 30', () => {
		const c = base('wizard', 19);
		c.asi = {
			lvl4: { featId: 'ability-score-improvement', abilities: ['str'] },
			lvl8: { featId: 'ability-score-improvement', abilities: ['dex', 'con'] },
			lvl19: { featId: 'boon-of-fate', abilities: ['str'] }
		};
		const f = finalAbilities(c);
		expect(f.str).toBe(17 + 2 + 1);
		expect(f.dex).toBe(15);
		expect(f.con).toBe(15);
		expect(
			applyAsi(
				{ str: 20, dex: 1, con: 1, int: 1, wis: 1, cha: 1 },
				{ ...c, asi: { lvl4: c.asi.lvl4 } }
			).str
		).toBe(20);
	});
	it('slots beyond level are ignored; totals flow into derived stats', () => {
		const c = base('fighter', 4);
		c.asi = {
			lvl4: { featId: 'ability-score-improvement', abilities: ['str'] },
			lvl8: { featId: 'ability-score-improvement', abilities: ['str'] }
		};
		const d = computeDerived(c);
		expect(d.abilities.str).toBe(19);
		expect(d.mods.str).toBe(4);
		expect(d.saves.find((s) => s.key === 'str')!.modifier).toBe(4 + d.prof);
	});
	it('Resilient grants a save proficiency', () => {
		const c = base('wizard', 4);
		c.asi = { lvl4: { featId: 'resilient', abilities: ['con'] } };
		expect(computeDerived(c).saves.find((s) => s.key === 'con')!.proficient).toBe(true);
	});
});

describe('asi validation', () => {
	it('unresolved slots are errors on field asi', () => {
		const c = base('fighter', 8);
		expect(validateCharacter(c).filter((i) => i.field === 'asi')).toHaveLength(3);
	});
	it('prerequisites', () => {
		const c = base('wizard', 4);
		c.baseAbilities.dex = 8;
		c.bgBonus = { int: 2, con: 1 };
		const o = Object.fromEntries(slotOptions(c, 'lvl4').map((x) => [x.id, x.blocker]));
		expect(o['sharpshooter']).toMatch(/DEX 13/);
		expect(o['war-caster']).toBeNull();
		expect(o['heavy-armor-master']).toMatch(/Heavy Armor Training/);
		expect(o['ability-score-improvement']).toBeNull();
		c.asi = { lvl4: { featId: 'sharpshooter', abilities: ['dex'] } };
		expect(validateAsi(c)).toHaveLength(1);
	});
	it('fighter can take heavy armor master; ASI cannot exceed 20', () => {
		const c = base('fighter', 4);
		expect(slotOptions(c, 'lvl4').find((x) => x.id === 'heavy-armor-master')!.blocker).toBeNull();
		c.baseAbilities.str = 19;
		c.asi = { lvl4: { featId: 'ability-score-improvement', abilities: ['str'] } };
		expect(validateAsi(c)).toHaveLength(1);
	});
});

describe('autofill / random validate for every class and level', () => {
	for (const level of [1, 4, 8, 12, 16, 19, 20])
		for (const cls of CLASSES.filter((x) => x.sourceId === 'phb2024')) {
			it(`${cls.id} L${level}`, () => {
				const c = base(cls.id, level);
				c.speciesId = SPECIES[0].id;
				c.backgroundId = BACKGROUNDS[0].id;
				const f = autofill({ ...c, bgBonus: {} }, { overwrite: true });
				expect(validateCharacter(f).filter((i) => i.level === 'error')).toEqual([]);
				const slots = asiSlots(cls.id, level);
				expect(Object.keys(defaultAsi(f))).toHaveLength(slots.length);
				if (level >= 19) expect(f.features).toMatch(/Epic Boon/);
			});
		}
	it('random character validates', () => {
		for (let i = 0; i < 40; i++) {
			const c = { ...newCharacter(), level: [4, 8, 16, 20][i % 4] };
			const r = randomCharacter(c);
			expect(validateCharacter(r).filter((x) => x.level === 'error')).toEqual([]);
		}
	});
});
