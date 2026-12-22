import { describe, expect, it } from 'vitest';
import { newCharacter } from '../storage';
import { computeDerived } from './engine';
import { capstoneBonuses, resourceLeft, restResources } from './effects';
import type { Character } from '../types';

const mk = (classId: string, over: Partial<Character> = {}): Character => ({
	...newCharacter(),
	speciesId: 'human',
	backgroundId: 'soldier',
	classId,
	level: 20,
	baseAbilities: { str: 15, dex: 14, con: 13, int: 12, wis: 10, cha: 8 },
	bgBonus: {},
	...over
});
const res = (d: ReturnType<typeof computeDerived>, id: string) =>
	d.resources.find((r) => r.id === id);

describe('effects at level 20', () => {
	it('barbarian: Primal Champion, Fast Movement, Rage, Unarmored Defense', () => {
		const d = computeDerived(mk('barbarian'));
		expect(d.abilities.str).toBe(19);
		expect(d.abilities.con).toBe(17);
		expect(d.speed).toBe(40);
		expect(d.extraAttacks).toBe(2);
		expect(d.initiativeAdvantage).toBe(true);
		expect(d.ac).toBe(10 + 2 + 3); // DEX 14, CON 17
		expect(res(d, 'rage')?.unlimited).toBe(true);
		expect(d.featureDice.find((x) => x.id === 'rage-damage')?.value).toBe('+4');
		expect(res(computeDerived(mk('barbarian', { level: 17 })), 'rage')?.max).toBe(6);
	});
	it('barbarian capstone caps at 25', () => {
		const d = computeDerived(
			mk('barbarian', { baseAbilities: { str: 20, dex: 14, con: 13, int: 12, wis: 10, cha: 8 } })
		);
		expect(d.abilities.str).toBe(24);
		expect(capstoneBonuses({ classId: 'wizard', level: 20, subclassId: '' })).toBeNull();
	});
	it('monk: Unarmored Movement +30, die, focus, all-save proficiency, +4 DEX/WIS', () => {
		const d = computeDerived(mk('monk'));
		expect(d.speed).toBe(60);
		expect(d.abilities.dex).toBe(18);
		expect(d.abilities.wis).toBe(14);
		expect(d.ac).toBe(10 + 4 + 2);
		expect(d.saves.every((s) => s.proficient)).toBe(true);
		expect(d.featureDice.find((x) => x.id === 'martial-arts')?.value).toBe('1d12');
		expect(res(d, 'focus-points')?.max).toBe(20);
		expect(computeDerived(mk('monk', { shield: true })).speed).toBe(30);
	});
	it('paladin: Aura of Protection, Lay On Hands 100, Channel Divinity 3', () => {
		const d = computeDerived(
			mk('paladin', { baseAbilities: { str: 15, dex: 8, con: 13, int: 12, wis: 10, cha: 16 } })
		);
		expect(d.saves.find((s) => s.key === 'dex')?.modifier).toBe(-1 + 3); // CHA +3
		expect(res(d, 'lay-on-hands')?.max).toBe(100);
		expect(res(d, 'channel-divinity')?.max).toBe(3);
		expect(d.extraAttacks).toBe(2);
		expect(d.attackRiders.some((r) => r.label === 'Radiant Strikes')).toBe(true);
	});
	it('rogue: Sneak Attack 10d6, Slippery Mind, Reliable Talent, Stroke of Luck', () => {
		const d = computeDerived(mk('rogue'));
		expect(d.featureDice.find((x) => x.id === 'sneak-attack')?.value).toBe('10d6');
		expect(d.saves.find((s) => s.key === 'wis')?.proficient).toBe(true);
		expect(d.saves.find((s) => s.key === 'cha')?.proficient).toBe(true);
		expect(d.skillFloor).toBe(10);
		expect(res(d, 'stroke-of-luck')?.recharge).toBe('short');
	});
	it('sorcerer: Sorcery Points 20, Innate Sorcery 2; Draconic Resilience', () => {
		const d = computeDerived(mk('sorcerer'));
		expect(res(d, 'sorcery-points')?.max).toBe(20);
		expect(res(d, 'innate-sorcery')?.max).toBe(2);
		const base = computeDerived(mk('sorcerer', { subclassId: '' })).hpMax;
		const dr = computeDerived(
			mk('sorcerer', {
				subclassId: 'phb2024-sorcerer-draconic-sorcery',
				baseAbilities: { str: 8, dex: 14, con: 13, int: 10, wis: 10, cha: 16 }
			})
		);
		expect(dr.hpMax - base).toBe(20);
		expect(dr.ac).toBe(10 + 2 + 3); // DEX 14, CHA 16
	});
	it('fighter: 4 attacks, Action Surge 2, Indomitable 3, Second Wind 4, Defense +1', () => {
		const d = computeDerived(
			mk('fighter', { armorId: 'chain-mail', choices: { 'fighter.fighting-style': ['defense'] } })
		);
		expect(d.extraAttacks).toBe(4);
		expect(res(d, 'action-surge')?.max).toBe(2);
		expect(res(d, 'indomitable')?.max).toBe(3);
		expect(res(d, 'second-wind')?.max).toBe(4);
		expect(d.ac).toBe(16 + 1);
		const noArmor = computeDerived(
			mk('fighter', { choices: { 'fighter.fighting-style': ['defense'] } })
		);
		expect(noArmor.ac).toBe(10 + 2);
	});
	it('bard: Jack of All Trades and Bardic Inspiration', () => {
		const d = computeDerived(
			mk('bard', { baseAbilities: { str: 8, dex: 14, con: 13, int: 12, wis: 10, cha: 15 } })
		);
		expect(d.initiative).toBe(2 + 3);
		const nonProf = d.skills.find((s) => !s.proficient && s.ability === 'dex')!;
		expect(nonProf.modifier).toBe(2 + 3);
		expect(res(d, 'bardic-inspiration')?.max).toBe(2);
		expect(res(d, 'bardic-inspiration')?.recharge).toBe('short');
	});
	it('ranger Roving, druid Magician bonus', () => {
		expect(computeDerived(mk('ranger')).speed).toBe(40);
		const d = computeDerived(
			mk('druid', {
				baseAbilities: { str: 8, dex: 14, con: 13, int: 10, wis: 16, cha: 8 },
				choices: { 'druid.primal-order': ['magician'] }
			})
		);
		expect(d.skills.find((s) => s.id === 'arcana')?.modifier).toBe(0 + 3);
	});
	it('rests restore counters', () => {
		const d = computeDerived(mk('fighter'));
		const used = { 'action-surge': 2, 'second-wind': 4, indomitable: 3 };
		const sr = restResources(d.resources, used, 'short');
		expect(sr['action-surge']).toBeUndefined();
		expect(sr['second-wind']).toBe(3);
		expect(sr.indomitable).toBe(3);
		expect(restResources(d.resources, used, 'long')).toEqual({});
		expect(resourceLeft(res(d, 'second-wind')!, used)).toBe(0);
	});
});
