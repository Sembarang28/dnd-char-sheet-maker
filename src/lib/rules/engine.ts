import {
	ABILITIES,
	SOURCES,
	ARMORS,
	SKILLS,
	findBackground,
	findClass,
	findSpecies,
	findSubclass
} from '../data/content';
import { originEffects, originSkillPicks, validateOrigin } from '../data/origins';
import { applyAsi, asiSaveProficiencies, validateAsi } from './asi';
import { applyCapstone, armorKind, computeEffects } from './effects';
import { choiceEffects, effectiveExpertise, skillChoicePicks, validateChoices } from './choices';
import type { AbilityKey, AbilityScores, Character, Issue } from '../types';

export const abilityMod = (score: number) => Math.floor((score - 10) / 2);
export const proficiencyBonus = (level: number) => Math.ceil(level / 4) + 1;
export const fmt = (n: number) => (n >= 0 ? `+${n}` : `${n}`);

export const POINT_BUY_BUDGET = 27;
export const pointBuyCost = (score: number) =>
	score <= 13 ? score - 8 : score === 14 ? 7 : score === 15 ? 9 : NaN;
export const pointBuyTotal = (a: AbilityScores) =>
	ABILITIES.reduce((sum, { key }) => sum + pointBuyCost(a[key]), 0);

export const roll4d6DropLowest = (rng: () => number = Math.random) => {
	const dice = Array.from({ length: 4 }, () => Math.floor(rng() * 6) + 1).sort((a, b) => a - b);
	return dice[1] + dice[2] + dice[3];
};

export function finalAbilities(
	c: Pick<Character, 'baseAbilities' | 'bgBonus'> &
		Partial<Pick<Character, 'asi' | 'classId' | 'level'>>
): AbilityScores {
	const out = { ...c.baseAbilities };
	for (const { key } of ABILITIES) out[key] = Math.min(20, out[key] + (c.bgBonus[key] ?? 0));
	// ASI / feat / Epic Boon picks (rules/asi.ts)
	const withAsi =
		c.asi && c.classId && c.level
			? applyAsi(out, { asi: c.asi, classId: c.classId, level: c.level })
			: out;
	// Capstones (Primal Champion, Body and Mind): rules/effects.ts
	return c.classId && c.level
		? applyCapstone(withAsi, { classId: c.classId, level: c.level, subclassId: '' })
		: withAsi;
}

const FULL: number[][] = [
	[2],
	[3],
	[4, 2],
	[4, 3],
	[4, 3, 2],
	[4, 3, 3],
	[4, 3, 3, 1],
	[4, 3, 3, 2],
	[4, 3, 3, 3, 1],
	[4, 3, 3, 3, 2],
	[4, 3, 3, 3, 2, 1],
	[4, 3, 3, 3, 2, 1],
	[4, 3, 3, 3, 2, 1, 1],
	[4, 3, 3, 3, 2, 1, 1],
	[4, 3, 3, 3, 2, 1, 1, 1],
	[4, 3, 3, 3, 2, 1, 1, 1],
	[4, 3, 3, 3, 2, 1, 1, 1, 1],
	[4, 3, 3, 3, 3, 1, 1, 1, 1],
	[4, 3, 3, 3, 3, 2, 1, 1, 1],
	[4, 3, 3, 3, 3, 2, 2, 1, 1]
];
const HALF: number[][] = [
	[2],
	[2],
	[3],
	[3],
	[4, 2],
	[4, 2],
	[4, 3],
	[4, 3],
	[4, 3, 2],
	[4, 3, 2],
	[4, 3, 3],
	[4, 3, 3],
	[4, 3, 3, 1],
	[4, 3, 3, 1],
	[4, 3, 3, 2],
	[4, 3, 3, 2],
	[4, 3, 3, 3, 1],
	[4, 3, 3, 3, 1],
	[4, 3, 3, 3, 2],
	[4, 3, 3, 3, 2]
];

/** Slot per spell level (index 0 = level 1). Warlock mengembalikan pact slots. */
export function spellSlots(classId: string, level: number) {
	const cls = findClass(classId);
	const l = Math.min(20, Math.max(1, level));
	if (!cls || cls.caster === 'none') return { slots: [] as number[], pact: null };
	if (cls.caster === 'full') return { slots: FULL[l - 1], pact: null };
	if (cls.caster === 'half') return { slots: HALF[l - 1], pact: null };
	const count = l === 1 ? 1 : l >= 17 ? 4 : l >= 11 ? 3 : 2;
	const slotLevel = Math.min(5, Math.ceil(l / 2));
	return { slots: [] as number[], pact: { count, level: slotLevel } };
}

export interface SkillRow {
	id: string;
	name: string;
	ability: AbilityKey;
	proficient: boolean;
	expertise: boolean;
	modifier: number;
}

/** Skills from background and class only (what species skill choices must not duplicate). */
export function baseSkillProficiencies(c: Pick<Character, 'backgroundId' | 'classSkills'>) {
	return new Set<string>([...(findBackground(c.backgroundId)?.skills ?? []), ...c.classSkills]);
}

export function skillProficiencies(
	c: Pick<Character, 'backgroundId' | 'classSkills' | 'classId' | 'speciesId' | 'level' | 'choices'>
) {
	return new Set<string>([
		...baseSkillProficiencies(c),
		...skillChoicePicks(c),
		...originSkillPicks(c)
	]);
}

export function computeDerived(c: Character) {
	const abilities = finalAbilities(c);
	const mods = Object.fromEntries(
		ABILITIES.map(({ key }) => [key, abilityMod(abilities[key])])
	) as Record<AbilityKey, number>;
	const prof = proficiencyBonus(c.level);
	const cls = findClass(c.classId);
	const profSkills = skillProficiencies(c);

	const fxc = computeEffects({
		classId: c.classId,
		subclassId: c.subclassId,
		level: c.level,
		choices: c.choices,
		mods,
		prof,
		armorKind: armorKind(c.armorId),
		shield: c.shield
	});

	const saves = ABILITIES.map(({ key, name }) => {
		const proficient =
			!!cls?.saves.includes(key) ||
			asiSaveProficiencies(c).includes(key) ||
			fxc.saveProfs.includes(key);
		return {
			key,
			name,
			proficient,
			modifier: mods[key] + (proficient ? prof : 0) + fxc.saveBonus
		};
	});

	const expertiseSet = new Set(effectiveExpertise(c));
	const skills: SkillRow[] = SKILLS.map((s) => {
		const proficient = profSkills.has(s.id);
		const expertise = proficient && expertiseSet.has(s.id);
		return {
			...s,
			proficient,
			expertise,
			modifier:
				mods[s.ability] +
				(proficient ? prof : fxc.halfProfSkills ? Math.floor(prof / 2) : 0) +
				(expertise ? prof : 0) +
				(fxc.skillBonus[s.id] ?? 0)
		};
	});

	const hitDie = cls?.hitDie ?? 8;
	const fx = choiceEffects(c);
	const ox = originEffects(c);
	const hpMax = Math.max(
		1,
		hitDie +
			mods.con +
			(c.level - 1) * (Math.floor(hitDie / 2) + 1 + mods.con) +
			fx.stats.hpPerLevel * c.level +
			fxc.hpFlat +
			ox.hpBonus
	);

	const armor = ARMORS.find((a) => a.id === c.armorId) ?? ARMORS[0];
	const dexPart = armor.maxDex === null ? mods.dex : Math.min(mods.dex, armor.maxDex);
	let ac = armor.base + dexPart + (c.shield ? 2 : 0);
	// Unarmored Defense (Barbarian: CON, Monk: WIS, no armor; Monk also no shield)
	if (armor.id === 'none')
		for (const f of fxc.acFormulas)
			ac = Math.max(ac, f.base + f.add.reduce((n, k) => n + mods[k], 0) + (c.shield ? 2 : 0));
	ac += fxc.acBonus;

	const spellMod = cls?.spellAbility ? mods[cls.spellAbility] : null;
	const spell =
		cls && cls.caster !== 'none' && spellMod !== null
			? {
					ability: cls.spellAbility!,
					dc: 8 + prof + spellMod,
					attack: prof + spellMod,
					...spellSlots(cls.id, c.level)
				}
			: null;

	const perception = skills.find((s) => s.id === 'perception')!;
	return {
		abilities,
		mods,
		prof,
		saves,
		skills,
		hpMax,
		ac,
		initiative: mods.dex + fxc.initiativeBonus + ox.initiativeBonus,
		initiativeAdvantage: fxc.initiativeAdvantage,
		speed: (fx.stats.speed ?? findSpecies(c.speciesId)?.speed ?? 30) + fxc.speedBonus,
		extraAttacks: fxc.extraAttacks,
		resources: [...fxc.resources, ...ox.resources],
		origin: ox,
		attackRiders: fxc.attackRiders,
		featureDice: fxc.dice,
		featureNotes: fxc.notes,
		skillFloor: fxc.skillFloor,
		darkvision: fx.stats.darkvision ?? 0,
		resistances: fx.resistances,
		passivePerception: 10 + perception.modifier,
		hitDie,
		spell,
		why: {
			hp: `Level 1: full d${hitDie} + CON; later levels use the average (${Math.floor(hitDie / 2) + 1}) + CON${fx.stats.hpPerLevel ? ` + ${fx.stats.hpPerLevel} per level (species)` : ''}`,
			ac: `${armor.name} ${armor.base}${armor.maxDex === null ? ' + DEX' : armor.maxDex ? ` + DEX (max ${armor.maxDex})` : ''}${c.shield ? ' + Shield 2' : ''}`,
			prof: `Level ${c.level} → +${prof}`
		}
	};
}

export function attackLine(
	a: {
		ability: AbilityKey | '';
		proficient: boolean;
		dice: string;
		dmgType: string;
		bonus: string;
		damage: string;
	},
	mods: Record<AbilityKey, number>,
	prof: number
) {
	if (!a.ability) return { bonus: a.bonus, damage: a.damage };
	const m = mods[a.ability];
	const bonus = fmt(m + (a.proficient ? prof : 0));
	const damage = `${a.dice}${m ? fmt(m) : ''} ${a.dmgType}`.trim();
	return { bonus, damage };
}

const findSubclassLevel = (classId: string) =>
	(({ cleric: 1, sorcerer: 1, warlock: 1, druid: 2, wizard: 2 }) as Record<string, number>)[
		classId
	] ?? 3;

export function validateCharacter(c: Character): Issue[] {
	const issues: Issue[] = [];
	const err = (field: string, message: string) => issues.push({ level: 'error', field, message });
	const warn = (field: string, message: string) =>
		issues.push({ level: 'warning', field, message });
	const cls = findClass(c.classId);
	const bg = findBackground(c.backgroundId);

	if (!c.name.trim()) err('name', 'Character name is required.');
	if (!findSpecies(c.speciesId)) err('species', 'Choose a species.');
	if (!bg) err('background', 'Choose a background.');
	if (!cls) err('class', 'Choose a class.');
	if (!Number.isInteger(c.level) || c.level < 1 || c.level > 20)
		err('level', 'Level must be 1–20.');

	if (cls) {
		const sub = findSubclass(c.subclassId);
		if (!sub && c.level >= (findSubclassLevel(cls.id) ?? 3))
			warn('subclass', 'No subclass chosen yet.');
		if (sub && sub.classId !== cls.id) err('subclass', 'Subclass does not match the class.');
		if (sub && c.level < sub.level)
			warn('subclass', `Subclass chosen early; its features start at level ${sub.level}.`);
		const bgSkills = new Set(bg?.skills ?? []);
		const chosen = c.classSkills;
		if (chosen.length !== cls.skillChoices)
			err('skills', `Choose exactly ${cls.skillChoices} class skills (${chosen.length} selected).`);
		if (cls.skillOptions !== 'any' && chosen.some((s) => !cls.skillOptions.includes(s)))
			err('skills', 'A chosen skill is not available to this class.');
		if (chosen.some((s) => bgSkills.has(s)))
			err('skills', 'A class skill overlaps a background skill.');
	}

	if (bg) {
		const plus2 = Object.entries(c.bgBonus).filter(([, v]) => v === 2);
		const plus1 = Object.entries(c.bgBonus).filter(([, v]) => v === 1);
		const ok =
			(plus2.length === 1 && plus1.length === 1 && Object.keys(c.bgBonus).length === 2) ||
			(plus1.length === 3 && Object.keys(c.bgBonus).length === 3);
		const allowed = Object.keys(c.bgBonus).every((k) => bg.abilities.includes(k as AbilityKey));
		if (!ok || !allowed)
			err(
				'bgBonus',
				"Background ability bonus must be +2/+1 or +1/+1/+1 on the background's abilities."
			);
	}

	const vals = ABILITIES.map(({ key }) => c.baseAbilities[key]);
	if (c.abilityMethod === 'standard') {
		if (vals.some((v) => !v))
			err('abilities', 'Some abilities are still empty; assign every standard array value.');
		else if ([...vals].sort((a, b) => b - a).join() !== '15,14,13,12,10,8')
			err('abilities', 'Standard array must use 15, 14, 13, 12, 10, 8 once each.');
	} else if (c.abilityMethod === 'pointbuy') {
		if (vals.some((v) => v < 8 || v > 15)) err('abilities', 'Point buy: scores must be 8–15.');
		else if (pointBuyTotal(c.baseAbilities) > POINT_BUY_BUDGET)
			err('abilities', `Point buy exceeds ${POINT_BUY_BUDGET} points.`);
	} else if (vals.some((v) => !Number.isInteger(v) || v < 1 || v > 20)) {
		err('abilities', 'Ability scores must be 1–20.');
	}

	issues.push(...validateAsi(c));
	issues.push(
		...validateOrigin(c, new Set([...baseSkillProficiencies(c), ...skillChoicePicks(c)]))
	);
	issues.push(...validateChoices(c, skillProficiencies(c), baseSkillProficiencies(c)));
	const srcRules = new Set(
		c.sourceIds.map((id) => SOURCES.find((x) => x.id === id)?.ruleset ?? '2024')
	);
	if (srcRules.size > 1)
		warn('sources', '2014 and 2024 sources are mixed; check rules compatibility.');
	return issues;
}
