import { describe, expect, it } from 'vitest';
import { newCharacter } from '../storage';
import { CLASSES, SUBCLASSES, BACKGROUNDS } from '../data/content';
import { autofill } from '../data/autofill';
import { findSpell } from '../data/spellDb';
import {
	defaultSubclassId,
	subclassFeaturesUpTo,
	subclassGrants,
	subclassRecord,
	withSubclassNames
} from '../data/subclassDb';
import { choiceEffects, pendingChoices } from './choices';
import { validateCharacter } from './engine';
import { featuresUpTo } from '../data/progression';
import type { Character } from '../types';

const SOURCES = ['phb2024', 'xge', 'tce'];
const make = (classId: string, level: number, subclassId = ''): Character =>
	autofill(
		{
			...newCharacter(),
			name: 'Test',
			sourceIds: SOURCES,
			classId,
			level,
			subclassId,
			speciesId: 'human',
			backgroundId: BACKGROUNDS[0].id
		},
		{ overwrite: true }
	);

describe('subclass database', () => {
	it('has a record with real features for every subclass in the app', () => {
		for (const s of SUBCLASSES) {
			const r = subclassRecord(s.id);
			expect(r, s.id).toBeTruthy();
			expect(r!.features.length, s.id).toBeGreaterThan(0);
			expect(r!.classId, s.id).toBe(s.classId);
			expect(r!.level, s.id).toBe(s.level);
			expect(
				r!.features.every((f) => f.level >= 1 && f.level <= 20 && f.name),
				s.id
			).toBe(true);
		}
		expect(SUBCLASSES.filter((s) => s.sourceId === 'phb2024')).toHaveLength(48);
	});
	it('every granted spell name resolves in the spell database', () => {
		const missing: string[] = [];
		for (const s of SUBCLASSES) {
			const r = subclassRecord(s.id)!;
			const tables = [...r.grantedSpells, ...Object.values(r.landSpells ?? {}).flat()];
			for (const t of tables)
				for (const n of t.spells)
					if (!findSpell(n) && n.toLowerCase() !== 'branding smite') missing.push(`${s.id}: ${n}`);
		}
		expect(missing).toEqual([]);
	});
	it('replaces placeholders with real names', () => {
		const id = 'phb2024-fighter-champion';
		expect(withSubclassNames(['Subclass Feature'], 7, id)).toEqual(['Additional Fighting Style']);
		expect(withSubclassNames(['Subclass Feature'], 7, '')).toEqual(['Subclass Feature']);
		expect(subclassFeaturesUpTo(id, 10).map((f) => f.name)).toContain('Heroic Warrior');
	});
});

describe('subclass spells', () => {
	it('Oath of Devotion grants by paladin level', () => {
		const c = make('paladin', 5, 'phb2024-paladin-oath-of-devotion');
		const g = subclassGrants(c).map((x) => x.name);
		expect(g).toEqual(['Protection from Evil and Good', 'Shield of Faith', 'Aid', 'Zone of Truth']);
		expect(choiceEffects(c).grants.map((x) => x.name)).toEqual(expect.arrayContaining(g));
		expect(subclassGrants({ ...c, level: 2 })).toEqual([]);
	});
	it('Circle of the Land depends on the land type choice', () => {
		const c = make('druid', 9, 'phb2024-druid-circle-of-the-land');
		expect(pendingChoices(c).some((d) => d.id === 'druid.land-type')).toBe(true);
		expect(c.choices['druid.land-type']).toHaveLength(1);
		c.choices['druid.land-type'] = ['polar'];
		const names = subclassGrants(c).map((g) => g.name);
		expect(names).toEqual([
			'Fog Cloud',
			'Hold Person',
			'Ray of Frost',
			'Sleet Storm',
			'Ice Storm',
			'Cone of Cold'
		]);
		expect(
			subclassGrants({ ...c, level: 5, choices: { 'druid.land-type': ['arid'] } }).map(
				(g) => g.name
			)
		).toContain('Fireball');
		// the choice does not exist for other subclasses
		const moon = make('druid', 9, 'phb2024-druid-circle-of-the-moon');
		expect(pendingChoices(moon).some((d) => d.id === 'druid.land-type')).toBe(false);
	});
	it('TCE artificer subclass spells', () => {
		const c = make('artificer', 5, 'alchemist-tce');
		expect(subclassGrants(c).map((g) => g.name)).toEqual(
			expect.arrayContaining(['Healing Word', 'Flaming Sphere'])
		);
	});
});

describe('default subclass', () => {
	it('every class gets one at its subclass level', () => {
		for (const cls of CLASSES.filter((k) => SOURCES.includes(k.sourceId))) {
			const lvl = Math.max(...SUBCLASSES.filter((s) => s.classId === cls.id).map((s) => s.level));
			const c = make(cls.id, lvl);
			expect(c.subclassId, cls.id).not.toBe('');
		}
		expect(make('artificer', 3).subclassId).toBe('alchemist-tce');
		expect(make('wizard', 3).subclassId).toBe('phb2024-wizard-evoker');
		expect(make('cleric', 1).subclassId).not.toBe('phb2024-cleric-life-domain'); // 2024 subclass is level 3
		expect(defaultSubclassId({ classId: 'fighter', level: 1, sourceIds: SOURCES })).toBe('');
	});
});

describe('exhaustive: every class x subclass at levels 3, 11, 20', () => {
	for (const s of SUBCLASSES) {
		it(s.id, () => {
			for (const level of [3, 11, 20]) {
				if (level < s.level) continue;
				const c = make(s.classId, level, s.id);
				expect(c.subclassId).toBe(s.id);
				const errs = validateCharacter(c).filter((i) => i.level === 'error');
				expect(
					errs.map((e) => e.message),
					`${s.id} L${level}`
				).toEqual([]);
				expect(c.features).not.toContain('Subclass Feature');
				const real = subclassFeaturesUpTo(s.id, level);
				expect(real.length).toBeGreaterThan(0);
				expect(c.features).toContain(real[0].name);
				expect(c.features).toContain(real[real.length - 1].name);
				// class table row names never show the placeholder once the subclass is known
				for (const r of featuresUpTo(c.classId, level))
					expect(withSubclassNames(r.names, r.level, s.id)).not.toContain('Subclass Feature');
			}
		});
	}
});
