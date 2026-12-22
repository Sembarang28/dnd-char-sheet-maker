import { describe, expect, it } from 'vitest';
import { newCharacter } from '../storage';
import { autofill } from '../data/autofill';
import { CLASSES } from '../data/content';
import { findSpell } from '../data/spellDb';
import { spellLimits } from '../data/progression';
import { validateCharacter } from './engine';
import {
	CHOICES,
	choiceEffects,
	masteryFor,
	optionAvailable,
	pendingChoices,
	pickOf,
	picked,
	spellbookSize,
	spellDamageBonus
} from './choices';

const make = (classId: string, level: number, speciesId = 'human', backgroundId = 'soldier') => {
	const base = {
		...newCharacter(),
		classId,
		level,
		speciesId,
		backgroundId,
		sourceIds: ['phb2024', 'tce'],
		choices: (speciesId === 'human'
			? { 'human.skillful': ['arcana'], 'human.versatile': ['alert'], 'human.size': ['medium'] }
			: {}) as Record<string, string[]>
	};
	return autofill(base, { overwrite: true });
};
const errors = (c: ReturnType<typeof make>) =>
	validateCharacter(c).filter((x) => x.level === 'error' && x.field === 'choices');

describe('class choices resolve for every class', () => {
	for (const k of CLASSES) {
		for (const level of [1, 5, 11, 17, 20]) {
			it(`${k.id} level ${level} auto-fills without choice errors`, () => {
				const c = make(k.id, level);
				expect(errors(c), `${k.id}@${level}`).toEqual([]);
			});
		}
	}
});

describe('weapon mastery', () => {
	const need: Record<string, number[]> = {
		barbarian: [2, 3, 4, 4, 4],
		fighter: [3, 4, 5, 6, 6],
		paladin: [2, 2, 2, 2, 2],
		ranger: [2, 2, 2, 2, 2],
		rogue: [2, 2, 2, 2, 2]
	};
	for (const [cls, counts] of Object.entries(need))
		it(`${cls} picks ${counts.join('/')} kinds at levels 1,5,11,17,20`, () => {
			[1, 5, 11, 17, 20].forEach((lvl, i) => {
				const c = make(cls, lvl);
				const d = CHOICES.find((x) => x.id === `${cls}.weapon-mastery`)!;
				expect(pickOf(d, lvl)).toBe(counts[i]);
				expect(picked(c, d.id)).toHaveLength(counts[i]);
				expect(choiceEffects(c).masteries).toHaveLength(counts[i]);
			});
		});
	it('barbarian only offers melee weapons, rogue only finesse/light martial', () => {
		const b = CHOICES.find((x) => x.id === 'barbarian.weapon-mastery')!;
		expect(b.options.some((o) => o.label === 'Longbow')).toBe(false);
		expect(b.options.some((o) => o.label === 'Greataxe' && o.mastery === 'Cleave')).toBe(true);
		const r = CHOICES.find((x) => x.id === 'rogue.weapon-mastery')!;
		expect(r.options.some((o) => o.label === 'Greatsword')).toBe(false);
		expect(r.options.some((o) => o.label === 'Rapier')).toBe(true);
	});
	it('mastery matches an attack row by weapon name', () => {
		const c = make('fighter', 5);
		const m = choiceEffects(c).masteries[0];
		expect(masteryFor(c, m.weapon)).toBe(m.mastery);
		expect(masteryFor(c, 'Unicorn horn')).toBeUndefined();
	});
});

describe('sorcerer / warlock / druid / bard / wizard picks', () => {
	it('metamagic 2/4/6 at levels 2/10/17', () => {
		const d = CHOICES.find((x) => x.id === 'sorcerer.metamagic')!;
		expect([1, 2, 9, 10, 16, 17].map((l) => pickOf(d, l))).toEqual([0, 2, 2, 4, 4, 6]);
		expect(d.options).toHaveLength(10);
		expect(picked(make('sorcerer', 17), d.id)).toHaveLength(6);
		expect(picked(make('sorcerer', 1), d.id)).toHaveLength(0);
	});
	it('invocations follow the table, respect prerequisites and grant spells', () => {
		const d = CHOICES.find((x) => x.id === 'warlock.invocations')!;
		expect([1, 2, 5, 7, 12, 18].map((l) => pickOf(d, l))).toEqual([1, 3, 5, 6, 8, 10]);
		const c = make('warlock', 20);
		const sel = picked(c, d.id);
		expect(sel).toHaveLength(10);
		for (const id of sel)
			expect(
				optionAvailable(
					c,
					d.options.find((o) => o.id === id)!,
					sel
				)
			).toBe(true);
		const lvl1 = make('warlock', 1);
		const one = d.options.find((o) => o.id === picked(lvl1, d.id)[0])!;
		expect(one.requires).toBeUndefined(); // level 1 picks must have no prerequisite
		// Eldritch Smite needs Pact of the Blade
		const smite = d.options.find((o) => o.id === 'eldritch-smite')!;
		expect(optionAvailable({ ...c, level: 20, choices: {} }, smite, [])).toBe(false);
		expect(optionAvailable({ ...c, level: 20, choices: {} }, smite, ['pact-of-the-blade'])).toBe(
			true
		);
		expect(optionAvailable({ ...c, level: 3, choices: {} }, smite, ['pact-of-the-blade'])).toBe(
			false
		);
	});
	it('Pact of the Tome adds 3 cantrips + 2 level 1 rituals; Agonizing Blast adds Cha', () => {
		const c = make('warlock', 5);
		expect(picked(c, 'warlock.invocations')).toContain('pact-of-the-tome');
		const tome = c.spells.filter((s) => s.from?.startsWith('warlock.invocations:pact-of-the-tome'));
		expect(tome.filter((s) => s.level === 0)).toHaveLength(3);
		const rit = tome.filter((s) => s.level === 1);
		expect(rit).toHaveLength(2);
		for (const r of rit) expect(findSpell(r.name)!.ritual).toBe(true);
		expect(spellDamageBonus(c, 'Eldritch Blast')).toBe('cha');
		expect(c.spells.some((s) => s.name === 'Eldritch Blast')).toBe(true);
	});
	it('Lessons of the First Ones adds an origin feat choice', () => {
		const c = make('warlock', 20);
		const sel = picked(c, 'warlock.invocations');
		if (sel.includes('lessons-of-the-first-ones'))
			expect(picked(c, 'warlock.lessons')).toHaveLength(1);
		const withLessons = {
			...c,
			choices: { ...c.choices, 'warlock.invocations': ['lessons-of-the-first-ones'] }
		};
		expect(pendingChoices(withLessons).some((d) => d.id === 'warlock.lessons')).toBe(true);
		const without = {
			...c,
			choices: { ...c.choices, 'warlock.invocations': ['pact-of-the-tome'] }
		};
		expect(pendingChoices(without).some((d) => d.id === 'warlock.lessons')).toBe(false);
	});
	it('Mystic Arcanum at 11/13/15/17 gives one spell each of level 6-9', () => {
		for (const [lvl, n] of [
			[10, 0],
			[11, 1],
			[13, 2],
			[15, 3],
			[17, 4]
		]) {
			const c = make('warlock', lvl);
			const arc = c.spells.filter((s) => s.from?.startsWith('warlock.arcanum-'));
			expect(arc, `level ${lvl}`).toHaveLength(n);
			arc.forEach((s, i) => {
				expect(s.level).toBe(6 + i);
				expect(findSpell(s.name)!.classes).toContain('warlock');
			});
		}
	});
	it('Magical Secrets: 2 off-list spells at level 10 that replace prepared slots', () => {
		const c = make('bard', 10);
		const ms = c.spells.filter((s) => s.from === 'bard.magical-secrets');
		expect(ms).toHaveLength(2);
		for (const s of ms) expect(findSpell(s.name)!.classes).not.toContain('bard');
		const prepared = c.spells.filter((s) => s.level > 0 && !s.from).length;
		expect(prepared + ms.length).toBeLessThanOrEqual(spellLimits('bard', 10).prepared);
		expect(make('bard', 9).spells.some((s) => s.from === 'bard.magical-secrets')).toBe(false);
	});
	it('Wild Shape forms 4/6/8 with level gates; Elemental Fury at 7', () => {
		const d = CHOICES.find((x) => x.id === 'druid.wild-shape-forms')!;
		expect([2, 4, 8].map((l) => pickOf(d, l))).toEqual([4, 6, 8]);
		expect(picked(make('druid', 2), d.id)).toHaveLength(4);
		const l2 = make('druid', 2);
		for (const id of picked(l2, d.id))
			expect(d.options.find((o) => o.id === id)!.requires!.level).toBeLessThanOrEqual(2);
		expect(picked(make('druid', 7), 'druid.elemental-fury')).toHaveLength(1);
		expect(picked(make('druid', 6), 'druid.elemental-fury')).toHaveLength(0);
	});
	it('Wizard spellbook is 6 + 2 per level and prepared spells come from it', () => {
		for (const lvl of [1, 5, 11, 17, 20]) {
			const c = make('wizard', lvl);
			const book = picked(c, 'wizard.spellbook');
			expect(book, `level ${lvl}`).toHaveLength(spellbookSize(lvl));
			const prepared = c.spells.filter((s) => s.level > 0 && !s.from);
			for (const s of prepared) expect(book).toContain(s.name);
		}
		expect(spellbookSize(1)).toBe(6);
		expect(spellbookSize(20)).toBe(44);
	});
	it('Cleric Blessed Strikes and Barbarian Primal Knowledge', () => {
		expect(picked(make('cleric', 7), 'cleric.blessed-strikes')).toHaveLength(1);
		expect(picked(make('barbarian', 3), 'barbarian.primal-knowledge')).toHaveLength(1);
		expect(picked(make('barbarian', 2), 'barbarian.primal-knowledge')).toHaveLength(0);
	});
});

describe('artificer spell counts', () => {
	it('cantrips 2/3/4 and prepared = Int mod + half level (min 1)', () => {
		expect([1, 9, 10, 13, 14, 20].map((l) => spellLimits('artificer', l).cantrips)).toEqual([
			2, 2, 3, 3, 4, 4
		]);
		expect(spellLimits('artificer', 1, 3).prepared).toBe(3);
		expect(spellLimits('artificer', 10, 3).prepared).toBe(8);
		expect(spellLimits('artificer', 1, -1).prepared).toBe(1);
	});
	it('autofilled artificer stays within the limits', () => {
		const c = make('artificer', 11);
		expect(c.spells.filter((s) => s.level === 0).length).toBeLessThanOrEqual(3);
		expect(errors(c)).toEqual([]);
	});
});
