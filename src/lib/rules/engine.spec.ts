import { describe, expect, it } from 'vitest';
import { newCharacter } from '../storage';
import {
	abilityMod,
	computeDerived,
	pointBuyTotal,
	proficiencyBonus,
	spellSlots,
	skillProficiencies,
	validateCharacter,
	roll4d6DropLowest
} from './engine';

const wizard = () => ({
	...newCharacter(),
	name: 'Test',
	speciesId: 'elf',
	choices: {
		'elf.lineage': ['high-elf'],
		'elf.ability': ['int'],
		'elf.keen-senses': ['survival'],
		'origin.bg.equip': ['A'],
		'origin.bg.ability': ['int'],
		'origin.bg.cantrips': ['Light', 'Mage Hand'],
		'origin.bg.spell': ['Shield'],
		'wizard.spellbook': [
			'Detect Magic',
			'Feather Fall',
			'Mage Armor',
			'Magic Missile',
			'Sleep',
			'Shield'
		]
	},
	languages: ['Elvish', 'Dwarvish'],
	backgroundId: 'sage',
	classId: 'wizard',
	level: 1,
	classSkills: ['insight', 'medicine'],
	bgBonus: { int: 2, con: 1 },
	baseAbilities: { str: 8, dex: 14, con: 13, int: 15, wis: 12, cha: 10 }
});

describe('rules engine', () => {
	it('ability modifier', () => {
		expect([1, 8, 10, 11, 15, 20].map(abilityMod)).toEqual([-5, -1, 0, 0, 2, 5]);
	});
	it('proficiency bonus', () => {
		expect([1, 4, 5, 9, 13, 17, 20].map(proficiencyBonus)).toEqual([2, 2, 3, 4, 5, 6, 6]);
	});
	it('point buy', () => {
		expect(pointBuyTotal({ str: 15, dex: 15, con: 15, int: 8, wis: 8, cha: 8 })).toBe(27);
	});
	it('derived stats level 1 wizard', () => {
		const d = computeDerived(wizard());
		expect(d.abilities.int).toBe(17);
		expect(d.hpMax).toBe(6 + 2); // d6 + CON 14 (+2)
		expect(d.ac).toBe(12); // 10 + DEX 2
		expect(d.spell?.dc).toBe(8 + 2 + 3);
		expect(d.spell?.attack).toBe(5);
		expect(d.saves.find((s) => s.key === 'int')?.modifier).toBe(5);
		expect(d.skills.find((s) => s.id === 'arcana')?.modifier).toBe(5);
		expect(d.passivePerception).toBe(11);
	});
	it('hp at higher level uses average', () => {
		expect(computeDerived({ ...wizard(), level: 3 }).hpMax).toBe(8 + 2 * (4 + 2));
	});
	it('armor and shield', () => {
		expect(computeDerived({ ...wizard(), armorId: 'half-plate', shield: true }).ac).toBe(
			15 + 2 + 2
		);
	});
	it('spell slots', () => {
		expect(spellSlots('wizard', 5).slots).toEqual([4, 3, 2]);
		expect(spellSlots('paladin', 1).slots).toEqual([2]);
		expect(spellSlots('warlock', 5).pact).toEqual({ count: 2, level: 3 });
		expect(spellSlots('fighter', 5).slots).toEqual([]);
	});
	it('validation', () => {
		expect(validateCharacter(wizard()).filter((i) => i.level === 'error')).toEqual([]);
		const bad = { ...wizard(), name: '', classSkills: ['arcana'] };
		const fields = validateCharacter(bad).map((i) => i.field);
		expect(fields).toContain('name');
		expect(fields).toContain('skills');
	});
	it('roll 4d6 drop lowest', () => {
		expect(roll4d6DropLowest(() => 0.99)).toBe(18);
		expect(roll4d6DropLowest(() => 0)).toBe(3);
	});
});

import { KITS, autofill, randomCharacter, recommendedSpells } from '../data/autofill';
import { findSpell } from '../data/spellDb';

describe('autofill', () => {
	it('recommended spells fit the class list, level cap, and limits for every caster', () => {
		for (const k of CLASSES.filter((x) => x.caster !== 'none')) {
			for (const level of [1, 5, 9, 13]) {
				const spells = recommendedSpells({
					...newCharacter(),
					classId: k.id,
					level,
					baseAbilities: { str: 10, dex: 10, con: 10, int: 15, wis: 15, cha: 15 }
				});
				const lim = spellLimits(k.id, level, 2);
				const slots = spellSlots(k.id, level);
				const max = slots.pact ? slots.pact.level : slots.slots.length;
				expect(
					spells.filter((s) => s.level === 0).length,
					`${k.id}@${level} cantrips`
				).toBeLessThanOrEqual(lim.cantrips);
				expect(
					spells.filter((s) => s.level > 0).length,
					`${k.id}@${level} prepared`
				).toBeLessThanOrEqual(lim.prepared);
				for (const s of spells) {
					const row = findSpell(s.name);
					expect(row, `${k.id}: ${s.name}`).toBeDefined();
					expect(row!.classes, `${k.id}: ${s.name}`).toContain(k.id);
					expect(s.level).toBeLessThanOrEqual(max);
				}
			}
		}
	});
	it('random characters validate for every class', () => {
		for (let i = 0; i < 60; i++) {
			const c = randomCharacter({ ...newCharacter(), sourceIds: ['phb2024'] });
			expect(
				validateCharacter(c).filter((x) => x.level === 'error'),
				c.classId
			).toEqual([]);
		}
	});
	it('level-3 wizard auto-fill fills spells, attacks, and features', () => {
		const c = autofill(
			{ ...wizard(), level: 3, classSkills: [], bgBonus: {}, spells: [] },
			{ overwrite: true }
		);
		expect(c.spells.length).toBeGreaterThan(3);
		expect(c.attacks.length).toBeGreaterThan(0);
		expect(c.features).toContain('Spellcasting');
		expect(c.spells.every((s) => s.level <= 2)).toBe(true);
	});
	it('unarmored defense barbarian', () => {
		const c = { ...wizard(), classId: 'barbarian', armorId: 'none' };
		const d = computeDerived(c);
		expect(d.ac).toBe(10 + d.mods.dex + d.mods.con);
	});
});

import { CLASSES, SUBCLASSES } from '../data/content';
describe('subclass', () => {
	it('every class has subclasses', () => {
		for (const k of CLASSES)
			expect(SUBCLASSES.filter((s) => s.classId === k.id).length, k.id).toBeGreaterThanOrEqual(4);
	});
	it('level-3 auto-fill picks a subclass; choosing early is only a warning', () => {
		const c = autofill({ ...wizard(), level: 3, subclassId: '' }, { overwrite: true });
		expect(c.subclassId).toContain('evoker');
		const early = { ...wizard(), subclassId: c.subclassId };
		const v = validateCharacter(early).filter((i) => i.field === 'subclass');
		expect(v.every((i) => i.level === 'warning')).toBe(true);
	});
});

import { PROGRESSION, progressionRows, proficiencyAt, spellLimits } from '../data/progression';
describe('progression', () => {
	it('every class has 20 levels and complete tables', () => {
		for (const k of CLASSES) {
			const p = PROGRESSION[k.id];
			expect(p, k.id).toBeDefined();
			expect(p.features).toHaveLength(20);
			for (const col of p.columns) expect(col.values, `${k.id}:${col.name}`).toHaveLength(20);
			if (p.cantrips) expect(p.cantrips).toHaveLength(20);
			if (p.prepared) expect(p.prepared).toHaveLength(20);
			expect(progressionRows(k.id)!.rows).toHaveLength(20);
		}
	});
	it('proficiency bonus per level', () => {
		expect([1, 4, 5, 9, 13, 17].map(proficiencyAt)).toEqual([2, 2, 3, 4, 5, 6]);
	});
	it('paladin example', () => {
		const rows = progressionRows('paladin')!.rows;
		expect(rows[4].features).toContain('Extra Attack');
		expect(rows[4].slots.slice(0, 2)).toEqual([4, 2]);
		expect(rows[2].features).toContain('Subclass');
		expect(spellLimits('paladin', 5).prepared).toBe(6);
		expect(spellLimits('wizard', 1)).toEqual({ cantrips: 3, prepared: 4 });
	});
	it('casters have slots or pact; non-casters do not', () => {
		for (const k of CLASSES) {
			const rows = progressionRows(k.id)!.rows;
			const has = rows.some((r) => r.slots.some(Boolean) || r.pact);
			expect(has, k.id).toBe(k.caster !== 'none');
		}
	});
});

import type { Character } from '../types';
import { ITEMS, itemByName } from '../data/items';
import { addItem, removeItem, applyStartingKit, applyStartingGold } from '../data/equipment';
describe('items & starting equipment', () => {
	it('catalog ids are unique and every kit item resolves or is plain gear', () => {
		expect(new Set(ITEMS.map((i) => i.id)).size).toBe(ITEMS.length);
		for (const [id, k] of Object.entries(KITS))
			for (const [name] of k.gear) expect(itemByName(name) ?? name, `${id}:${name}`).toBeTruthy();
	});
	it('adding armor, shield, and weapon updates AC and attacks', () => {
		const c: Character = {
			...wizard(),
			armorId: 'none',
			equipment: [],
			attacks: [],
			classId: 'fighter'
		};
		addItem(c, itemByName('Chain Mail')!);
		addItem(c, itemByName('Shield')!);
		addItem(c, itemByName('Longsword')!);
		expect(c.armorId).toBe('chain-mail');
		expect(c.shield).toBe(true);
		expect(c.attacks.map((a) => a.name)).toContain('Longsword');
		removeItem(c, itemByName('Chain Mail')!);
		expect(c.armorId).toBe('none');
	});
	it('gold mode spends and refunds gold', () => {
		const c: Character = { ...wizard(), classId: 'fighter', backgroundId: '' }; // no background gold
		applyStartingGold(c);
		expect(c.currency.gp).toBe(155);
		expect(addItem(c, itemByName('Greatsword')!, { spendGold: true })).toBe(true);
		expect(c.currency.gp).toBe(105);
		expect(addItem(c, itemByName('Plate Armor')!, { spendGold: true })).toBe(false);
		removeItem(c, itemByName('Greatsword')!, { refund: true });
		expect(c.currency.gp).toBe(155);
	});
	it('class kit equips gear', () => {
		const c: Character = { ...wizard(), classId: 'paladin' };
		applyStartingKit(c);
		expect(c.armorId).toBe('chain-mail');
		expect(c.shield).toBe(true);
		expect(c.equipment.some((e) => e.name === 'Longsword')).toBe(true);
	});
});

import { SOURCES, findClass as findCls } from '../data/content';
describe('TCE source', () => {
	it('is selectable and brings the Artificer and its subclasses', () => {
		expect(SOURCES.map((s) => s.id)).toEqual(['phb2024', 'xge', 'tce']);
		expect(findCls('artificer')?.sourceId).toBe('tce');
		const subs = SUBCLASSES.filter((s) => s.classId === 'artificer');
		expect(subs.map((s) => s.name).sort()).toEqual([
			'Alchemist',
			'Armorer',
			'Artillerist',
			'Battle Smith'
		]);
		expect(SUBCLASSES.filter((s) => s.sourceId === 'tce').length).toBe(30);
		expect(SUBCLASSES.filter((s) => s.sourceId === 'xge').length).toBeGreaterThanOrEqual(30);
	});
	it('random characters with all sources still validate (incl. Artificer)', () => {
		const seen = new Set<string>();
		for (let i = 0; i < 150; i++) {
			const c = randomCharacter({ ...newCharacter(), sourceIds: ['phb2024', 'xge', 'tce'] });
			seen.add(c.classId);
			expect(
				validateCharacter(c).filter((x) => x.level === 'error'),
				c.classId
			).toEqual([]);
		}
		expect(seen.has('artificer')).toBe(true);
	});
	it('mixing 2014 and 2024 sources warns', () => {
		const c = { ...wizard(), sourceIds: ['phb2024', 'tce'] };
		expect(validateCharacter(c).some((i) => i.field === 'sources')).toBe(true);
	});
});

import { effectiveExpertise, pendingChoices, choiceEffects } from './choices';
describe('class choices as data', () => {
	const base = (classId: string, level: number): Character => ({
		...newCharacter(),
		name: 'T',
		speciesId: 'human',
		backgroundId: 'soldier',
		classId,
		level,
		sourceIds: ['phb2024']
	});
	it('Paladin with Blessed Warrior gets two Cleric cantrips', () => {
		const c = autofill(base('paladin', 2), { overwrite: true });
		const granted = c.spells.filter((s) => s.from === 'paladin.fighting-style');
		expect(c.choices['paladin.fighting-style']).toEqual(['blessed-warrior']);
		expect(granted).toHaveLength(2);
		for (const g of granted) expect(findSpell(g.name)!.classes).toContain('cleric');
		expect(validateCharacter(c).filter((i) => i.level === 'error')).toEqual([]);
	});
	it('Ranger with Druidic Warrior gets two Druid cantrips; another style removes them', () => {
		const c = autofill(base('ranger', 2), { overwrite: true });
		expect(c.spells.filter((s) => s.from === 'ranger.fighting-style')).toHaveLength(2);
		c.choices['ranger.fighting-style'] = ['archery'];
		expect(choiceEffects(c).spellPicks).toHaveLength(0);
		expect(
			validateCharacter(c).filter((i) => i.level === 'error' && i.field === 'choices')
		).toEqual([]);
	});
	it('Thaumaturge adds a cantrip and Protector adds armor training', () => {
		const t = base('cleric', 1);
		t.choices = { 'cleric.divine-order': ['thaumaturge'] };
		expect(choiceEffects(t).extraCantrips).toEqual([{ list: 'cleric', count: 1 }]);
		const p = base('cleric', 1);
		p.choices = { 'cleric.divine-order': ['protector'] };
		expect(choiceEffects(p).proficiencies.map((x) => x.value)).toEqual([
			'Martial weapons',
			'Heavy armor'
		]);
		const filled = autofill(
			{ ...base('cleric', 1), choices: { 'cleric.divine-order': ['thaumaturge'] } },
			{ overwrite: false }
		);
		expect(filled.spells.filter((s) => s.level === 0).length).toBe(4);
	});
	it('Rogue expertise doubles proficiency on chosen skills', () => {
		const c = autofill(base('rogue', 1), { overwrite: true });
		const ex = effectiveExpertise(c);
		expect(ex).toHaveLength(2);
		const d = computeDerived(c);
		for (const id of ex) {
			const row = d.skills.find((s) => s.id === id)!;
			expect(row.expertise).toBe(true);
			expect(row.modifier).toBe(d.mods[row.ability] + d.prof * 2);
		}
	});
	it('unresolved choices are reported', () => {
		const c = base('cleric', 1);
		expect(pendingChoices(c).map((d) => d.id)).toContain('cleric.divine-order');
		expect(validateCharacter(c).some((i) => i.field === 'choices')).toBe(true);
	});
	it('every class at several levels validates after auto-fill', () => {
		for (const k of CLASSES.filter((x) => x.sourceId === 'phb2024'))
			for (const level of [1, 2, 6, 9]) {
				const c = autofill(base(k.id, level), { overwrite: true });
				expect(
					validateCharacter(c).filter((i) => i.level === 'error'),
					`${k.id}@${level}`
				).toEqual([]);
			}
	});
});

import { SPECIES } from '../data/content';
describe('species lineages and traits as data', () => {
	const mk = (
		speciesId: string,
		level = 1,
		classId = 'wizard',
		choices: Record<string, string[]> = {}
	): Character => ({
		...newCharacter(),
		name: 'S',
		speciesId,
		backgroundId: 'sage',
		classId,
		level,
		choices,
		sourceIds: ['phb2024']
	});
	it('Wood Elf: speed 35, cantrip at 1, level-3 and level-5 spells appear with the chosen ability', () => {
		const c = mk('elf', 5, 'wizard', { 'elf.lineage': ['wood-elf'], 'elf.ability': ['wis'] });
		expect(computeDerived(c).speed).toBe(35);
		const g = choiceEffects(c).grants;
		expect(g.map((x) => x.name)).toEqual(['Druidcraft', 'Longstrider', 'Pass without Trace']);
		expect(g.every((x) => x.ability === 'wis')).toBe(true);
		expect(choiceEffects({ ...c, level: 1 }).grants.map((x) => x.name)).toEqual(['Druidcraft']);
	});
	it('Drow has Darkvision 120 and its three spells', () => {
		const c = mk('elf', 5, 'wizard', { 'elf.lineage': ['drow'], 'elf.ability': ['int'] });
		expect(computeDerived(c).darkvision).toBe(120);
		expect(choiceEffects(c).grants.map((x) => x.name)).toEqual([
			'Dancing Lights',
			'Faerie Fire',
			'Darkness'
		]);
	});
	it('Tiefling legacy gives resistance, Thaumaturge, and lineage spells', () => {
		const c = mk('tiefling', 3, 'warlock', {
			'tiefling.legacy': ['infernal'],
			'tiefling.ability': ['cha']
		});
		expect(computeDerived(c).resistances).toEqual(['Fire']);
		expect(
			choiceEffects(c)
				.grants.map((x) => x.name)
				.sort()
		).toEqual(['Fire Bolt', 'Hellish Rebuke', 'Thaumaturgy']);
	});
	it('Dragonborn ancestry sets the resistance; Dwarf gets +1 HP per level', () => {
		expect(
			computeDerived(mk('dragonborn', 1, 'fighter', { 'dragonborn.ancestry': ['silver'] }))
				.resistances
		).toEqual(['Cold']);
		const dwarf = mk('dwarf', 4, 'fighter');
		const plain = mk('human', 4, 'fighter');
		expect(computeDerived(dwarf).hpMax - computeDerived(plain).hpMax).toBe(4);
		expect(computeDerived(dwarf).resistances).toContain('Poison');
	});
	it('Human Skillful adds a skill proficiency; Gnome lineages differ', () => {
		const c = mk('human', 1, 'fighter', { 'human.skillful': ['arcana'] });
		expect(skillProficiencies(c).has('arcana')).toBe(true);
		const forest = mk('gnome', 1, 'wizard', {
			'gnome.lineage': ['forest-gnome'],
			'gnome.ability': ['int']
		});
		const rock = mk('gnome', 1, 'wizard', {
			'gnome.lineage': ['rock-gnome'],
			'gnome.ability': ['int']
		});
		expect(choiceEffects(forest).grants.map((x) => x.name)).toEqual([
			'Minor Illusion',
			'Speak with Animals'
		]);
		expect(choiceEffects(rock).grants.map((x) => x.name)).toEqual(['Mending', 'Prestidigitation']);
	});
	it('Aasimar Celestial Revelation only appears from level 3', () => {
		expect(pendingChoices(mk('aasimar', 2)).map((d) => d.id)).not.toContain('aasimar.revelation');
		expect(pendingChoices(mk('aasimar', 3)).map((d) => d.id)).toContain('aasimar.revelation');
	});
	it('missing lineage is a species error, resolved by auto-fill for every species and level', () => {
		expect(validateCharacter(mk('elf')).some((i) => i.field === 'speciesChoices')).toBe(true);
		for (const sp of SPECIES.filter((x) => x.sourceId === 'phb2024'))
			for (const level of [1, 3, 5]) {
				const c = autofill(mk(sp.id, level, 'fighter'), { overwrite: true });
				expect(
					validateCharacter(c).filter((i) => i.level === 'error'),
					`${sp.id}@${level}`
				).toEqual([]);
			}
	});
});

import { DAMAGE_TYPE_DEFS } from '../data/damageTypes';
import { DAMAGE_TYPES as SPELL_DAMAGE_TYPES } from '../data/spellDb';
describe('damage types', () => {
	it('match the 13 types of the 2024 PHB and cover every spell damage type', () => {
		expect(DAMAGE_TYPE_DEFS).toHaveLength(13);
		expect(DAMAGE_TYPE_DEFS.map((d) => d.name).sort()).toEqual([...SPELL_DAMAGE_TYPES].sort());
		expect(DAMAGE_TYPE_DEFS.find((d) => d.id === 'radiant')?.examples).toBe(
			'Holy energy, searing radiation'
		);
	});
});

describe('auto-fill keeps species choices', () => {
	it('overwrite mode does not reset the chosen lineage or ancestry', () => {
		const c: Character = {
			...wizard(),
			classId: 'fighter',
			speciesId: 'elf',
			choices: {
				'elf.lineage': ['wood-elf'],
				'elf.ability': ['wis'],
				'elf.keen-senses': ['perception']
			},
			classSkills: []
		};
		const out = autofill(c, { overwrite: true });
		expect(out.choices['elf.lineage']).toEqual(['wood-elf']);
		expect(out.choices['elf.ability']).toEqual(['wis']);
		const t: Character = {
			...wizard(),
			classId: 'paladin',
			speciesId: 'tiefling',
			choices: {
				'tiefling.legacy': ['infernal'],
				'tiefling.ability': ['cha'],
				'tiefling.size': ['medium']
			},
			classSkills: []
		};
		expect(autofill(t, { overwrite: true }).choices['tiefling.legacy']).toEqual(['infernal']);
	});
});
