import { describe, expect, it } from 'vitest';
import { newCharacter } from '../storage';
import { BACKGROUNDS, CLASSES, SPECIES } from '../data/content';
import { autofill } from '../data/autofill';
import { applyStartingGold, applyStartingKit, syncBackgroundGear } from '../data/equipment';
import {
	originChoices,
	originEffects,
	resolveOrigin,
	speciesTraitLines,
	validateOrigin
} from '../data/origins';
import { computeDerived, validateCharacter } from './engine';
import type { Character } from '../types';

const mk = (over: Partial<Character> = {}): Character => ({
	...newCharacter(),
	name: 'Tester',
	speciesId: 'human',
	backgroundId: 'soldier',
	classId: 'fighter',
	level: 20,
	...over
});
const full = (over: Partial<Character> = {}) => autofill(mk(over), { overwrite: true });

describe('origin: backgrounds', () => {
	it('names the tool proficiency and makes kind choices selectable', () => {
		const c = full({ backgroundId: 'acolyte' });
		expect(originEffects(c).tools.map((t) => t.name)).toContain("Calligrapher's Supplies");
		const g = full({ backgroundId: 'guard' });
		expect(originChoices(g).some((d) => d.id === 'origin.bg.tool')).toBe(true);
		expect(g.choices['origin.bg.tool']).toHaveLength(1);
		expect(originEffects(g).tools[0].name).toBe(g.choices['origin.bg.tool'][0]);
	});
	it('Option A gives items + gold; Option B gives 50 gp; separate from the class kit', () => {
		const c = mk({ backgroundId: 'acolyte', classId: 'wizard' });
		c.choices = { 'origin.bg.equip': ['A'] };
		applyStartingKit(c);
		expect(c.currency.gp).toBe(5 + 8);
		expect(c.equipment.some((e) => e.source === 'background' && e.name === 'Robe')).toBe(true);
		c.choices['origin.bg.equip'] = ['B'];
		syncBackgroundGear(c);
		expect(c.currency.gp).toBe(5 + 50);
		expect(c.equipment.some((e) => e.source === 'background')).toBe(false);
		applyStartingGold(c);
		expect(c.currency.gp).toBe(55 + 50);
		expect(c.equipment).toHaveLength(0);
	});
	it('languages: Common + 2 chosen, plus class languages', () => {
		const c = full({ classId: 'rogue' });
		expect(c.languages).toHaveLength(2);
		const l = originEffects(c).languages;
		expect(l).toContain('Common');
		expect(l).toContain("Thieves' Cant");
		expect(originEffects(full({ classId: 'druid' })).languages).toContain('Druidic');
		const bad = { ...c, languages: ['Draconic'] };
		expect(validateOrigin(bad).length).toBeGreaterThan(0);
	});
});

describe('origin: feats', () => {
	it('Alert adds PB to initiative, Tough adds 2 HP per level', () => {
		const a = full({ backgroundId: 'criminal', classId: 'fighter' });
		expect(computeDerived(a).initiative).toBe(computeDerived(a).mods.dex + 6);
		const base = full({ backgroundId: 'farmer', classId: 'fighter' });
		const d = computeDerived(base);
		const noTough = computeDerived({ ...base, backgroundId: 'soldier' });
		expect(d.hpMax - noTough.hpMax).toBeGreaterThanOrEqual(40 - 20); // 2/level minus differing CON
		expect(originEffects(base).hpBonus).toBe(40);
	});
	it('Lucky is a resource; Skilled grants skills', () => {
		const m = full({ backgroundId: 'merchant' });
		expect(computeDerived(m).resources.find((r) => r.label === 'Luck Points')?.max).toBe(6);
		const s = full({ backgroundId: 'scribe', classId: 'wizard' });
		const picks = s.choices['origin.bg.skilled'];
		expect(picks).toHaveLength(3);
		const d = computeDerived(s);
		for (const p of picks.filter((x) => x.startsWith('skill:')))
			expect(d.skills.find((k) => k.id === p.slice(6))?.proficient).toBe(true);
	});
	it('Magic Initiate grants spells and a free cast', () => {
		const c = full({ backgroundId: 'acolyte', classId: 'fighter' });
		const fx = originEffects(c);
		expect(fx.grants.filter((g) => g.level === 0)).toHaveLength(2);
		expect(fx.grants.filter((g) => g.level === 1)).toHaveLength(1);
		expect(fx.grants[0].source).toBe('Magic Initiate (Cleric)');
		expect(fx.resources.some((r) => r.label.includes('free cast'))).toBe(true);
	});
	it('Musician, Crafter, Tavern Brawler', () => {
		expect(
			originEffects(full({ backgroundId: 'entertainer' })).tools.length
		).toBeGreaterThanOrEqual(3);
		expect(originEffects(full({ backgroundId: 'artisan' })).tools.length).toBeGreaterThanOrEqual(4);
		const t = full({ backgroundId: 'sailor' });
		expect(t.attacks.some((a) => a.name.includes('Tavern Brawler') && a.dice === '1d4')).toBe(true);
	});
	it('Human Versatile feat adds its own choices', () => {
		const c = mk({ speciesId: 'human' });
		c.choices = { 'human.versatile': ['magic-initiate'] };
		expect(originChoices(c).some((d) => d.id === 'origin.human.list')).toBe(true);
	});
});

describe('origin: species traits', () => {
	it('Dragonborn breath weapon uses PB, dice and DC', () => {
		const c = mk({
			speciesId: 'dragonborn',
			level: 17,
			baseAbilities: { str: 10, dex: 10, con: 14, int: 10, wis: 10, cha: 10 }
		});
		c.choices = { 'dragonborn.ancestry': ['red'] };
		const t = speciesTraitLines(c).find((x) => x.name === 'Breath Weapon')!;
		expect(t.text).toContain('4d10 Fire');
		expect(t.text).toContain('DC 8'.replace('8', String(8 + 2 + 6)));
		expect(t.resource?.max).toBe(6);
	});
	it('level-gated traits are flagged', () => {
		const c = mk({ speciesId: 'goliath', level: 3 });
		expect(speciesTraitLines(c).find((x) => x.name === 'Large Form')?.locked).toBe(true);
		expect(speciesTraitLines({ ...c, level: 5 }).find((x) => x.name === 'Large Form')?.locked).toBe(
			false
		);
	});
	it('every species has one-line text for each trait', () => {
		for (const s of SPECIES) {
			const lines = speciesTraitLines(mk({ speciesId: s.id, level: 20 }));
			expect(lines.length).toBeGreaterThan(2);
			for (const l of lines) expect(l.text.length).toBeGreaterThan(8);
		}
	});
});

describe('origin: every species x background validates', () => {
	const classes = CLASSES.filter((k) => k.sourceId === 'phb2024');
	for (const sp of SPECIES.filter((s) => s.sourceId === 'phb2024'))
		it(`${sp.name} with every background`, () => {
			BACKGROUNDS.filter((b) => b.sourceId === 'phb2024').forEach((bg, i) => {
				const cls = classes[i % classes.length];
				const c = full({ speciesId: sp.id, backgroundId: bg.id, classId: cls.id });
				const issues = validateCharacter(c).filter((x) => x.level === 'error');
				expect(issues.map((x) => `${sp.id}/${bg.id}/${cls.id}: ${x.field} ${x.message}`)).toEqual(
					[]
				);
				resolveOrigin(c);
				expect(validateOrigin(c)).toEqual([]);
			});
		});
});

import { choiceEffects as fx } from './choices';
import { newCharacter as fresh } from '../storage';
describe('duplicate granted spells', () => {
	it('lists a spell granted by two sources once, with both sources', () => {
		const c = {
			...fresh(),
			classId: 'warlock',
			speciesId: 'tiefling',
			level: 5,
			choices: { 'tiefling.legacy': ['infernal'], 'tiefling.ability': ['cha'] }
		};
		const names = fx(c).grants.map((g) => g.name.toLowerCase());
		expect(new Set(names).size).toBe(names.length);
	});
});

import { SPELL_DB } from '../data/spellDb';
describe('spell database', () => {
	it('has no two spells with the same name (keyed lists in the UI rely on it)', () => {
		const names = SPELL_DB.map((s) => s.name.toLowerCase());
		expect(names.filter((n, i) => names.indexOf(n) !== i)).toEqual([]);
	});
});
