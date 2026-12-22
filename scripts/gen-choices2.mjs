// Adds the creation-time class choices (Weapon Mastery, Metamagic, Invocations, Arcanum, Magical Secrets,
// Wild Shape forms, Elemental Fury, Blessed Strikes, Primal Knowledge, spellbook) to
// src/lib/data/db/class-choices.json. Idempotent: re-running replaces its own entries.
// Source data: data/phb2024/items/weapons.json, data/phb2024/class-features/{sorcerer,warlock}.json,
// PHB 2024 appendix B (beasts, extracted by hand into BEASTS below). Summaries are our own wording.
import { readFileSync, writeFileSync } from 'node:fs';
const root = new URL('..', import.meta.url).pathname;
const J = (p) => JSON.parse(readFileSync(root + p, 'utf8'));
const out = root + 'src/lib/data/db/class-choices.json';
const db = JSON.parse(readFileSync(out, 'utf8'));
const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const lv = (fn) => Array.from({ length: 20 }, (_, i) => fn(i + 1));
const steps = (def, ...pairs) => lv((l) => pairs.reduce((v, [from, val]) => (l >= from ? val : v), def));

const MY = [];

// ---------- Weapon Mastery ----------
const MASTERY_NOTE = {
	Cleave: 'On a melee hit, make a melee attack against a second creature next to the first (once per turn, no ability mod to damage).',
	Graze: 'On a miss, still deal damage equal to your ability modifier.',
	Nick: 'Make the extra Light-weapon attack as part of the Attack action instead of as a bonus action.',
	Push: 'On a hit, push a Large or smaller target up to 10 ft away.',
	Sap: 'On a hit, the target has Disadvantage on its next attack roll.',
	Slow: 'On a hit, the target loses 10 ft of Speed until your next turn.',
	Topple: 'On a hit, force a Constitution save or the target falls Prone.',
	Vex: 'On a hit, gain Advantage on your next attack against that target.'
};
const weapons = J('data/phb2024/items/weapons.json').entries
	.filter((e) => !['Musket', 'Pistol'].includes(e.name)) // firearms are not Player's Handbook weapons
	.map((e) => ({ name: e.name, cat: e.weapon.category, melee: e.weapon.melee, props: e.weapon.properties, mastery: e.weapon.mastery }));
const wm = (id, classId, label, filter, pickByLevel) => ({
	id: `${classId}.weapon-mastery`,
	classId,
	level: 1,
	label,
	kind: 'multi',
	weapons: true,
	pickByLevel,
	options: weapons.filter(filter).map((w) => ({
		id: slug(w.name),
		label: w.name,
		mastery: w.mastery,
		note: `${w.cat === 'simple' ? 'Simple' : 'Martial'} ${w.melee ? 'melee' : 'ranged'}; ${w.mastery}: ${MASTERY_NOTE[w.mastery]}`
	}))
});
MY.push(
	wm('b', 'barbarian', 'Weapon Mastery', (w) => w.melee, steps(2, [4, 3], [10, 4])),
	wm('f', 'fighter', 'Weapon Mastery', () => true, steps(3, [4, 4], [10, 5], [16, 6])),
	wm('p', 'paladin', 'Weapon Mastery', () => true, lv(() => 2)),
	wm('r', 'ranger', 'Weapon Mastery', () => true, lv(() => 2)),
	// Rogues are proficient with Simple weapons and Martial weapons that have Finesse or Light.
	wm('ro', 'rogue', 'Weapon Mastery', (w) => w.cat === 'simple' || w.props.some((p) => p === 'Finesse' || p === 'Light'), lv(() => 2))
);
for (const d of MY) d.prefer = ['greatsword', 'greataxe', 'longsword', 'longbow', 'rapier', 'shortsword', 'scimitar', 'handaxe', 'dagger', 'shortbow', 'javelin', 'warhammer', 'halberd', 'glaive', 'maul'];
db.masteryNotes = MASTERY_NOTE;

// ---------- Sorcerer: Metamagic ----------
const META = {
	'Careful Spell': 'Chosen creatures automatically succeed on the save against your spell.',
	'Distant Spell': 'Double a spell range, or make a touch spell range 30 ft.',
	'Empowered Spell': 'Reroll some damage dice (up to your Charisma modifier).',
	'Extended Spell': 'Double a spell duration (max 24 hours).',
	'Heightened Spell': 'One target has Disadvantage on its first save against the spell.',
	'Quickened Spell': 'Cast a spell that takes an action as a bonus action.',
	'Seeking Spell': 'Reroll a missed spell attack roll.',
	'Subtle Spell': 'Cast without Verbal or Somatic components.',
	'Transmuted Spell': 'Change the spell damage type to another listed type.',
	'Twinned Spell': 'Target a second creature with a single-target spell.'
};
const sorc = J('data/phb2024/class-features/sorcerer.json');
MY.push({
	id: 'sorcerer.metamagic',
	classId: 'sorcerer',
	level: 2,
	label: 'Metamagic',
	kind: 'multi',
	detail: true,
	pickByLevel: steps(0, [2, 2], [10, 4], [17, 6]),
	prefer: ['quickened-spell', 'twinned-spell', 'subtle-spell', 'empowered-spell', 'heightened-spell', 'careful-spell'],
	options: sorc.metamagicOptions.map((m) => ({
		id: slug(m.name),
		label: m.name,
		cost: m.cost.replace('Sorcery Point', 'SP').replace('SPs', 'SP'),
		note: META[m.name]
	}))
});

// ---------- Warlock: Eldritch Invocations ----------
const warlock = J('data/phb2024/class-features/warlock.json');
const inv = (name, o) => ({ name, ...o });
const G = (spell, level, from = 1) => [{ type: 'grant-spells', ability: 'cha', spells: [{ name: spell, level, from }] }];
const DMG_CANTRIPS = ['Eldritch Blast', 'Chill Touch', 'Poison Spray', 'Toll the Dead', 'Mind Sliver', 'Thunderclap'];
const SPEAR_CANTRIPS = ['Eldritch Blast', 'Poison Spray', 'Toll the Dead', 'Mind Sliver']; // damaging, range 10+ ft
const ATTACK_CANTRIPS = ['Eldritch Blast', 'Chill Touch']; // attack-roll cantrips on the Warlock list
const INV = [
	inv('Armor of Shadows', { note: 'Cast Mage Armor on yourself at will, no slot.', effects: G('Mage Armor', 1) }),
	inv('Ascendant Step', { requires: { level: 5 }, note: 'Cast Levitate on yourself at will, no slot.', effects: G('Levitate', 2) }),
	inv('Call of the Void', { requires: { level: 5, options: ['pact-of-the-legion'] }, note: 'Find Familiar via Pact of the Legion may be a Fel Imp or Voidwalker, with extra familiar benefits.' }),
	inv('Curse of Corruption', { requires: { level: 5 }, note: 'Enemies cursed by your Warlock spell can take Necrotic damage equal to your Charisma modifier at turn start.' }),
	inv("Devil's Sight", { requires: { level: 2 }, note: 'See normally in Dim Light and Darkness (even magical) within 120 ft.' }),
	inv('Devouring Blade', { requires: { level: 12, options: ['thirsting-blade'] }, note: 'Thirsting Blade grants two extra attacks instead of one.' }),
	inv('Eldritch Mind', { note: 'Advantage on Constitution saves to maintain Concentration.' }),
	inv('Eldritch Smite', { requires: { level: 5, options: ['pact-of-the-blade'] }, note: 'Once per turn, expend a Pact Magic slot on a pact weapon hit for extra Force damage and Prone.' }),
	inv('Expendable Minions', { requires: { level: 9, options: ['pact-of-the-chain', 'pact-of-the-legion'] }, note: 'When your familiar or a summoned creature dies, someone within 60 ft regains HP equal to Warlock level + Cha mod.' }),
	inv('Fiendish Vigor', { requires: { level: 2 }, note: 'Cast False Life on yourself at will, no slot, always with maximum temporary HP.', effects: G('False Life', 1) }),
	inv('Gaze of Two Minds', { requires: { level: 5 }, note: 'Bonus action: perceive through a touched willing creature senses.' }),
	inv('Gift of the Depths', { requires: { level: 5 }, note: 'Breathe underwater, Swim Speed equal to your Speed, and Water Breathing once per Long Rest.', effects: G('Water Breathing', 3) }),
	inv('Gift of the Protectors', { requires: { level: 9, options: ['pact-of-the-tome'] }, note: 'Book of Shadows page names creatures that drop to 1 HP instead of 0 (once each per Long Rest).' }),
	inv('Health Funnel', { requires: { level: 2, options: ['pact-of-the-chain', 'pact-of-the-legion'] }, note: 'Spend Hit Dice to give temporary HP to your familiar or a commanded Fiend.' }),
	inv('Investment of the Chain Master', { requires: { level: 5, options: ['pact-of-the-chain'] }, note: 'Familiar gains Fly or Swim Speed, better attacks, save DC, and Resistance.' }),
	inv('Legion Summoning', { requires: { level: 9, options: ['pact-of-the-legion'] }, note: 'Cast Planar Binding once per Long Rest without a slot (summons a Fiend).', effects: G('Planar Binding', 5) }),
	inv('Lessons of the First Ones', { requires: { level: 2 }, note: 'Gain one Origin feat of your choice (chosen below).' }),
	inv('Lifedrinker', { requires: { level: 9, options: ['pact-of-the-blade'] }, note: 'Pact weapon hit adds 1d6 Necrotic/Psychic/Radiant and lets you spend a Hit Die to heal.' }),
	inv('Mask of Many Faces', { requires: { level: 2 }, note: 'Cast Disguise Self at will, no slot.', effects: G('Disguise Self', 1) }),
	inv('Master Demonologist', { requires: { level: 5, options: ['pact-of-the-chain', 'pact-of-the-legion'] }, note: 'Fiends you command also deal your Hex extra damage.' }),
	inv('Master of Myriad Forms', { requires: { level: 5 }, note: 'Cast Alter Self at will, no slot.', effects: G('Alter Self', 2) }),
	inv('Misty Visions', { requires: { level: 2 }, note: 'Cast Silent Image at will, no slot.', effects: G('Silent Image', 1) }),
	inv('One with Shadows', { requires: { level: 5 }, note: 'In Dim Light or Darkness, cast Invisibility on yourself at will.', effects: G('Invisibility', 2) }),
	inv('Otherworldly Leap', { requires: { level: 2 }, note: 'Cast Jump on yourself at will, no slot.', effects: G('Jump', 1) }),
	inv('Pact of the Blade', { note: 'Bonus action: conjure or bond a pact weapon (Simple or Martial melee).' }),
	inv('Pact of the Chain', { note: 'Learn Find Familiar (no slot) with special familiar forms.', effects: G('Find Familiar', 1) }),
	inv('Pact of the Legion', { note: 'Learn Find Familiar (no slot) as a Fel Imp; extra Fiend features.', effects: G('Find Familiar', 1) }),
	inv('Pact of the Tome', {
		note: 'Book of Shadows: 3 cantrips and 2 level 1 rituals from any class list, prepared as Warlock spells.',
		effects: [
			{ type: 'choose-spells', list: 'any', level: 0, count: 3, countsAs: 'warlock' },
			{ type: 'choose-spells', list: 'any', level: 1, count: 2, countsAs: 'warlock', ritual: true }
		]
	}),
	inv('Thirsting Blade', { requires: { level: 5, options: ['pact-of-the-blade'] }, note: 'Extra Attack with your pact weapon (attack twice).' }),
	inv('Visions of Distant Realms', { requires: { level: 9 }, note: 'Cast Arcane Eye at will, no slot.', effects: G('Arcane Eye', 4) }),
	inv('Whispers of the Grave', { requires: { level: 7 }, note: 'Cast Speak with Dead at will, no slot.', effects: G('Speak with Dead', 3) }),
	inv('Witch Sight', { requires: { level: 15 }, note: 'Truesight 30 ft.' })
];
for (const c of DMG_CANTRIPS)
	INV.push(inv(`Agonizing Blast (${c})`, { requires: { level: 2, spell: c }, note: `Add your Charisma modifier to ${c} damage rolls.`, effects: [{ type: 'damage-bonus', spell: c, ability: 'cha' }] }));
for (const c of SPEAR_CANTRIPS)
	INV.push(inv(`Eldritch Spear (${c})`, { requires: { level: 2, spell: c }, note: `${c} range increases by 30 ft per Warlock level.` }));
for (const c of ATTACK_CANTRIPS)
	INV.push(inv(`Repelling Blast (${c})`, { requires: { level: 2, spell: c }, note: `When ${c} hits a Large or smaller creature, push it up to 10 ft.` }));
// sanity: every invocation the book lists exists here (variants count as their base name)
const have = new Set(INV.map((i) => i.name.replace(/ \(.*\)$/, '')));
for (const o of warlock.invocationOptions) if (!have.has(o.name)) throw new Error('missing invocation ' + o.name);
INV.sort((a, b) => a.name.localeCompare(b.name));
MY.push({
	id: 'warlock.invocations',
	classId: 'warlock',
	level: 1,
	label: 'Eldritch Invocations',
	kind: 'multi',
	detail: true,
	pickByLevel: [1, 3, 3, 3, 5, 5, 6, 6, 7, 7, 7, 8, 8, 8, 9, 9, 9, 10, 10, 10],
	prefer: ['pact-of-the-tome', 'agonizing-blast-eldritch-blast', 'eldritch-mind', 'armor-of-shadows', 'devil-s-sight', 'repelling-blast-eldritch-blast', 'fiendish-vigor', 'mask-of-many-faces', 'misty-visions', 'otherworldly-leap', 'lessons-of-the-first-ones', 'eldritch-spear-eldritch-blast', 'one-with-shadows', 'ascendant-step', 'master-of-myriad-forms', 'whispers-of-the-grave', 'visions-of-distant-realms', 'gift-of-the-depths', 'witch-sight'],
	options: INV.map((i) => ({ id: slug(i.name), label: i.name, note: i.note, requires: i.requires && { ...i.requires, options: i.requires.options }, effects: i.effects ?? [] }))
});
MY.push({
	id: 'warlock.lessons',
	classId: 'warlock',
	level: 2,
	label: 'Lessons of the First Ones (Origin feat)',
	kind: 'option',
	fromFeats: 'origin',
	when: { choice: 'warlock.invocations', option: 'lessons-of-the-first-ones' }
});
const arc = (l, spellLevel) => ({
	id: `warlock.arcanum-${spellLevel}`,
	classId: 'warlock',
	level: l,
	label: `Mystic Arcanum (level ${spellLevel})`,
	kind: 'spells',
	pick: 1,
	spells: { lists: ['warlock'], minLevel: spellLevel, maxLevel: spellLevel, countsAs: 'warlock', store: 'spells', prefer: ['Eyebite', 'Circle of Death', 'Finger of Death', 'Plane Shift', 'Etherealness', 'Dominate Monster', 'Power Word Stun', 'Power Word Kill', 'Foresight', 'True Polymorph'] },
	options: []
});
MY.push(arc(11, 6), arc(13, 7), arc(15, 8), arc(17, 9));

// ---------- Bard: Magical Secrets ----------
MY.push({
	id: 'bard.magical-secrets',
	classId: 'bard',
	level: 10,
	label: 'Magical Secrets',
	kind: 'spells',
	pick: 2,
	spells: { lists: ['cleric', 'druid', 'wizard'], exclude: ['bard'], minLevel: 1, maxLevel: 'caster', countsAs: 'bard', store: 'spells', countsPrepared: true, prefer: ['Counterspell', 'Spirit Guardians', 'Fireball', 'Revivify', 'Haste', 'Banishment', 'Conjure Animals'] },
	options: []
});

// ---------- Wizard: spellbook ----------
MY.push({
	id: 'wizard.spellbook',
	classId: 'wizard',
	level: 1,
	label: 'Spellbook',
	kind: 'spells',
	pickByLevel: lv((l) => 6 + 2 * (l - 1)),
	spells: { lists: ['wizard'], minLevel: 1, maxLevel: 'caster', countsAs: 'wizard', store: 'choices', prefer: ['Detect Magic', 'Feather Fall', 'Mage Armor', 'Magic Missile', 'Sleep', 'Shield', 'Find Familiar', 'Misty Step', 'Counterspell', 'Fireball'] },
	options: []
});

// ---------- Druid: Wild Shape forms, Elemental Fury ----------
const BEASTS = [
	['Ape', 'Medium', '1/2'], ['Badger', 'Tiny', '0'], ['Bat', 'Tiny', '0', 1], ['Black Bear', 'Medium', '1/2'], ['Boar', 'Medium', '1/4'], ['Brown Bear', 'Large', '1'], ['Camel', 'Large', '1/8'], ['Cat', 'Tiny', '0'], ['Constrictor Snake', 'Large', '1/4'], ['Crab', 'Tiny', '0'], ['Crocodile', 'Large', '1/2'], ['Dire Wolf', 'Large', '1'], ['Draft Horse', 'Large', '1/4'], ['Elk', 'Large', '1/4'], ['Frog', 'Tiny', '0'], ['Giant Badger', 'Medium', '1/4'], ['Giant Crab', 'Medium', '1/8'], ['Giant Goat', 'Large', '1/2'], ['Giant Seahorse', 'Large', '1/2'], ['Giant Spider', 'Large', '1'], ['Giant Weasel', 'Medium', '1/8'], ['Goat', 'Medium', '0'], ['Hawk', 'Tiny', '0', 1], ['Lion', 'Large', '1'], ['Lizard', 'Tiny', '0'], ['Mastiff', 'Medium', '1/8'], ['Mule', 'Medium', '1/8'], ['Octopus', 'Small', '0'], ['Owl', 'Tiny', '0', 1], ['Panther', 'Medium', '1/4'], ['Pony', 'Medium', '1/8'], ['Rat', 'Tiny', '0'], ['Raven', 'Tiny', '0', 1], ['Reef Shark', 'Medium', '1/2'], ['Riding Horse', 'Large', '1/4'], ['Scorpion', 'Tiny', '0'], ['Spider', 'Tiny', '0'], ['Tiger', 'Large', '1'], ['Venomous Snake', 'Tiny', '1/8'], ['Warhorse', 'Large', '1/2'], ['Weasel', 'Tiny', '0'], ['Wolf', 'Medium', '1/4']
];
const crLevel = (cr) => (cr === '1' ? 8 : cr === '1/2' ? 4 : 2);
MY.push({
	id: 'druid.wild-shape-forms',
	classId: 'druid',
	level: 2,
	label: 'Wild Shape: known forms',
	kind: 'multi',
	pickByLevel: steps(0, [2, 4], [4, 6], [8, 8]),
	prefer: ['rat', 'riding-horse', 'spider', 'wolf', 'panther', 'black-bear', 'crocodile', 'brown-bear', 'giant-spider', 'dire-wolf', 'lion', 'tiger', 'hawk', 'owl'],
	options: BEASTS.map(([n, size, cr, fly]) => ({
		id: slug(n),
		label: n,
		note: `${size} Beast, CR ${cr}${fly ? ', Fly Speed' : ''}`,
		requires: { level: Math.max(crLevel(cr), fly ? 8 : 0) }
	}))
});
const feat2 = (classId, id, level, label, options) => ({ id, classId, level, label, kind: 'option', options });
MY.push(
	feat2('druid', 'druid.elemental-fury', 7, 'Elemental Fury', [
		{ id: 'potent-spellcasting', label: 'Potent Spellcasting', note: 'Add your Wisdom modifier to Druid cantrip damage.', effects: [{ type: 'note', text: 'Elemental Fury: Potent Spellcasting - add your Wisdom modifier to damage from Druid cantrips.' }] },
		{ id: 'primal-strike', label: 'Primal Strike', note: 'Once per turn, a weapon or Beast-form hit deals +1d8 Cold, Fire, Lightning, or Thunder (8d at level 15).', effects: [{ type: 'note', text: 'Elemental Fury: Primal Strike - once per turn, +1d8 Cold/Fire/Lightning/Thunder on a weapon or Beast-form hit (2d8 from level 15).' }] }
	]),
	feat2('cleric', 'cleric.blessed-strikes', 7, 'Blessed Strikes', [
		{ id: 'divine-strike', label: 'Divine Strike', note: 'Once per turn, a weapon hit deals +1d8 Necrotic or Radiant (2d8 at level 14).', effects: [{ type: 'note', text: 'Blessed Strikes: Divine Strike - once per turn, +1d8 Necrotic or Radiant on a weapon hit (2d8 from level 14).' }] },
		{ id: 'potent-spellcasting', label: 'Potent Spellcasting', note: 'Add your Wisdom modifier to Cleric cantrip damage.', effects: [{ type: 'note', text: 'Blessed Strikes: Potent Spellcasting - add your Wisdom modifier to damage from Cleric cantrips.' }] }
	])
);
// ---------- Barbarian: Primal Knowledge (extra skill from the level 1 list) ----------
MY.push({
	id: 'barbarian.primal-knowledge',
	classId: 'barbarian',
	level: 3,
	label: 'Primal Knowledge (skill)',
	kind: 'skill',
	pick: 1,
	options: ['animal-handling', 'athletics', 'intimidation', 'nature', 'perception', 'survival']
});

const mine = new Set(MY.map((d) => d.id));
db.choices = [...db.choices.filter((d) => !mine.has(d.id)), ...MY];
writeFileSync(out, JSON.stringify(db, null, '\t') + '\n');
console.log('wrote', MY.length, 'choices');
