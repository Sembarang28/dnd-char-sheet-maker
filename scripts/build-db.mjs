// Builds slim app databases from the extracted book JSON in data/ (drops verbatim `text`).
// Usage: node scripts/build-db.mjs
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';

const DAMAGE_TYPES = [
	'Acid',
	'Bludgeoning',
	'Cold',
	'Fire',
	'Force',
	'Lightning',
	'Necrotic',
	'Piercing',
	'Poison',
	'Psychic',
	'Radiant',
	'Slashing',
	'Thunder'
];
const clean = (s) =>
	(s ?? '')
		.replace(/\*{1,3}Using a Higher-Level Spell Slot\.?\*{1,3}[\s\S]*$/i, '')
		.replace(/\*{1,3}Cantrip Upgrade\.?\*{1,3}[\s\S]*$/i, '')
		.replace(/[*_`#>]/g, '')
		.replace(/\s+/g, ' ')
		.trim();

/** 1–2 sentences, max ~200 chars, cut at a sentence boundary. */
function brief(text) {
	const t = clean(text);
	const sentences = t.match(/[^.!?]+[.!?]+(?:\s|$)/g) ?? [t];
	let out = '';
	for (const s of sentences) {
		if ((out + s).length > 200 && out) break;
		out += s;
		if (out.length >= 90) break;
	}
	out = out.trim() || t.slice(0, 200);
	return out.length > 230 ? out.slice(0, 227).trimEnd() + '…' : out;
}

const shortTime = (t) =>
	/^bonus/i.test(t)
		? 'Bonus Action'
		: /^reaction/i.test(t)
			? 'Reaction'
			: /^action/i.test(t)
				? 'Action'
				: t.length > 24
					? t.split(',')[0]
					: t;

const src = JSON.parse(readFileSync('data/phb2024/spells/spells.json', 'utf8')).entries;
const rows = src.map((s) => {
	const text = clean(s.text);
	const heal =
		text.match(/regains? (?:a number of )?Hit Points equal to (\d+d\d+(?: \+ \d+)?)/i) ??
		text.match(/regains? (\d+d\d+(?: \+ \d+)?) Hit Points/i);
	const damage = (s.damage ?? []).filter((d) => DAMAGE_TYPES.includes(d.type));
	return {
		id: s.id,
		name: s.name,
		level: s.level,
		school: s.school,
		time: shortTime(s.castingTime),
		range: s.range,
		duration: s.duration,
		components: [s.components?.v && 'V', s.components?.s && 'S', s.components?.m && 'M']
			.filter(Boolean)
			.join(', '),
		material: s.components?.materialText ?? null,
		concentration: !!s.concentration,
		ritual: !!s.ritual,
		classes: s.classes.map((c) => c.toLowerCase()),
		damage,
		heal: heal ? heal[1] : null,
		save: s.save ?? null,
		upcast: !!s.upcast,
		desc: brief(s.text)
	};
});
mkdirSync('src/lib/data/db', { recursive: true });
writeFileSync(
	'src/lib/data/db/spells-xphb.json',
	JSON.stringify({ source: 'XPHB', ruleset: '2024', count: rows.length, spells: rows })
);
console.log(
	'spells',
	rows.length,
	'with damage',
	rows.filter((r) => r.damage.length).length,
	'heal',
	rows.filter((r) => r.heal).length
);

// ---------- Extra sources: XGE + TCE (2014 rules) and the feats of every source ----------
const load = (p) => {
	const d = JSON.parse(readFileSync(p, 'utf8'));
	return Array.isArray(d) ? d : d.entries;
};
const sid = { XPHB: 'phb2024', XGE: 'xge', TCE: 'tce' };

const subclasses = [...load('data/xge/subclasses.json'), ...load('data/tce/subclasses.json')].map(
	(s) => ({
		id: s.id,
		name: s.name,
		classId: s.classId,
		sourceId: sid[s.source],
		level: s.level,
		summary: brief(s.summary ?? ''),
		features: (s.features ?? []).map((f) => ({ level: f.level, name: f.name })),
		grantedSpells: (s.grantedSpells ?? []).map((g) => ({ level: g.level, spells: g.spells }))
	})
);
writeFileSync(
	'src/lib/data/db/subclasses-extra.json',
	JSON.stringify({ count: subclasses.length, subclasses })
);

const prereqText = (p) =>
	!p
		? null
		: (p.text ??
			([
				p.level && `Level ${p.level}`,
				...(p.abilities ?? []).map((a) =>
					a.options ? `${a.options.join('/').toUpperCase()} ${a.min}+` : String(a)
				),
				p.proficiency,
				...(p.species ?? [])
			]
				.filter(Boolean)
				.join(', ') ||
				null));
const feats = [
	...load('data/phb2024/feats/feats.json'),
	...load('data/xge/feats.json'),
	...load('data/tce/feats.json')
].map((f) => ({
	id: f.id,
	name: f.name,
	sourceId: sid[f.source],
	category: f.category,
	prerequisite: prereqText(f.prerequisite),
	abilityIncrease: f.abilityIncrease
		? `${(f.abilityIncrease.options ?? []).join('/').toUpperCase()} +${f.abilityIncrease.amount ?? 1}`
		: null,
	repeatable: !!f.repeatable,
	desc: brief(f.text ?? f.summary ?? ''),
	benefits: (f.benefits ?? [])
		.map((b) => (b.name ? `${b.name}: ${brief(b.summary ?? '')}` : brief(b.summary ?? '')))
		.filter(Boolean)
		.slice(0, 6)
}));
writeFileSync('src/lib/data/db/feats.json', JSON.stringify({ count: feats.length, feats }));

const tceSpells = load('data/tce/spells.json').map((s) => ({
	id: s.id,
	name: s.name,
	sourceId: 'tce',
	level: s.level,
	school: s.school ?? '—',
	classes: s.classes,
	concentration: !!s.concentration,
	ritual: !!s.ritual,
	desc: 'Only the spell-list entry is in the supplied TCE file; read the full spell in the book.'
}));
writeFileSync(
	'src/lib/data/db/spells-extra.json',
	JSON.stringify({ count: tceSpells.length, spells: tceSpells })
);

const art = JSON.parse(readFileSync('data/tce/classes.json', 'utf8')).entries[0];
writeFileSync(
	'src/lib/data/db/artificer.json',
	JSON.stringify({
		features: art.features
			.map((f) => ({ level: f.level, name: f.name }))
			.filter((f) => !/^Optional Rule/.test(f.name)),
		summary: brief(art.summary ?? '')
	})
);
console.log('subclasses', subclasses.length, 'feats', feats.length, 'tce spells', tceSpells.length);

// ---------- Codex reference tabs: actions, conditions, rules glossary, magic items, downtime ----------
const longer = (text, max = 420) => {
	const t = clean(text);
	if (t.length <= max) return t;
	const cut = t.slice(0, max);
	const end = Math.max(cut.lastIndexOf('. '), cut.lastIndexOf('; '));
	return (end > 120 ? cut.slice(0, end + 1) : cut.trimEnd() + '…').trim();
};
const sidOf = (s) => ({ XPHB: 'phb2024', PHB2024: 'phb2024', XGE: 'xge', TCE: 'tce' })[s] ?? 'phb2024';

const ref = {
	actions: load('data/phb2024/rules/actions.json').map((a) => ({
		id: a.id, name: a.name, sourceId: sidOf(a.source), time: a.time, category: a.category, desc: longer(a.text ?? a.summary)
	})),
	conditions: load('data/phb2024/rules/conditions.json').map((a) => ({
		id: a.id, name: a.name, sourceId: sidOf(a.source), type: a.type, effects: (a.effects ?? []).map((e) => clean(e)), desc: longer(a.summary || a.text, 300)
	})),
	glossary: load('data/phb2024/rules/rules-glossary.json').map((a) => ({
		id: a.id, name: a.name, sourceId: 'phb2024', desc: longer(a.text ?? a.summary)
	})),
	magicItems: load('data/tce/magic-items.json').map((a) => ({
		id: a.id, name: a.name, sourceId: 'tce', type: a.type ?? null, rarity: a.rarity ?? null,
		attunement: a.attunement === true ? 'Requires attunement' : typeof a.attunement === 'string' ? `Requires attunement by a ${a.attunement}` : null,
		tags: a.tags ?? [], desc: longer(a.text ?? a.summary, 360)
	})),
	downtime: load('data/xge/downtime.json').map((a) => ({
		id: a.id, name: a.name, sourceId: 'xge', cost: a.cost ?? null, time: a.time ?? null, desc: longer(a.text ?? a.summary, 360)
	}))
};
writeFileSync('src/lib/data/db/reference.json', JSON.stringify(ref));
console.log('reference', Object.fromEntries(Object.entries(ref).map(([k, v]) => [k, v.length])));

// ===================== ORIGIN (agent: origin) — src/lib/data/db/origins.json =====================
// Backgrounds (tool proficiency, Option A items + gold, Option B gold), tool lists, class starting gold.
{
	const rd = (p) => {
		const j = JSON.parse(readFileSync(p, 'utf8'));
		return j.entries ?? j;
	};
	const itemFiles = ['gear', 'tools', 'weapons', 'armor', 'packs', 'items'];
	const itemById = new Map();
	for (const f of itemFiles) {
		try {
			for (const e of rd(`data/phb2024/items/${f}.json`)) if (e?.id && !itemById.has(e.id.replace(/-/g, ''))) itemById.set(e.id.replace(/-/g, ''), e);
		} catch {}
	}
	const toolsAll = rd('data/phb2024/items/tools.json');
	const names = (pred) => toolsAll.filter(pred).map((t) => t.name);
	const ARTISAN = [
		"Alchemist's Supplies", "Brewer's Supplies", "Calligrapher's Supplies", "Carpenter's Tools",
		"Cartographer's Tools", "Cobbler's Tools", "Cook's Utensils", "Glassblower's Tools", "Jeweler's Tools",
		"Leatherworker's Tools", "Mason's Tools", "Painter's Supplies", "Potter's Tools", "Smith's Tools",
		"Tinker's Tools", "Weaver's Tools", "Woodcarver's Tools"
	];
	const GAMING = ['Dice', 'Dragonchess', 'Playing Cards', 'Three-Dragon Ante'];
	const INSTRUMENT = names((t) => t.type === 'instrument');
	const OTHER = ['Disguise Kit', 'Forgery Kit', 'Herbalism Kit', "Navigator's Tools", "Poisoner's Kit", "Thieves' Tools"];
	const KIND_ITEM = { 'artisans-tools-xphb': 'artisan', 'gaming-set-xphb': 'gaming', 'musical-instrument-xphb': 'instrument' };
	const kindOf = (s) => (/Artisan/i.test(s) ? 'artisan' : /Gaming/i.test(s) ? 'gaming' : /Instrument/i.test(s) ? 'instrument' : null);
	const ALT = { 'travelers-clothes-xphb': "Traveler's Clothes", 'healers-kit-xphb': "Healer's Kit", 'fine-clothes-xphb': 'Fine Clothes', 'iron-pot-xphb': 'Iron Pot', 'bolt-xphb': 'Bolt', 'arrow-xphb': 'Arrow', 'hooded-lantern-xphb': 'Hooded Lantern', 'holy-symbol-xphb': 'Holy Symbol' };
	// weights not in the extracted data (per unit, lb); PHB 2024 gear table values
	const WT = { 'fine-clothes-xphb': 6, 'iron-pot-xphb': 10, 'bolt-xphb': 0.075, 'arrow-xphb': 0.05, 'hooded-lantern-xphb': 2, 'holy-symbol-xphb': 1 };
	const backgrounds = {};
	for (const b of rd('data/phb2024/origins/backgrounds.json')) {
		const id = b.id.replace(/-xphb$/, '');
		const t = b.tools?.[0] ?? '';
		const kind = kindOf(t);
		const featBase = b.feat.replace(/-(cleric|druid|wizard)-xphb$/, '').replace(/-xphb$/, '');
		const mi = /^magic-initiate-(cleric|druid|wizard)/.exec(b.feat);
		backgrounds[id] = {
			feat: featBase,
			featList: mi ? mi[1] : null,
			tool: kind ? { kind } : { fixed: t },
			gearA: b.equipment.optionA.map((i) => {
				const def = itemById.get(i.item.replace(/-/g, ''));
				return {
					name: ALT[i.item] ?? def?.name ?? i.item.replace(/-xphb$/, '').replace(/-/g, ' '),
					qty: i.qty,
					weight: def?.weightLb || WT[i.item] || 0,
					kind: KIND_ITEM[i.item] ?? null
				};
			}),
			goldA: b.equipment.optionAGold,
			goldB: b.equipment.optionBGold
		};
	}
	const classGold = {};
	for (const c of rd('data/phb2024/classes/classes.json'))
		classGold[c.id.replace(/-xphb$/, '')] = { A: c.startingEquipment.optionAGold, B: c.startingEquipment.optionBGold };
	mkdirSync('src/lib/data/db', { recursive: true });
	writeFileSync(
		'src/lib/data/db/origins.json',
		JSON.stringify({ backgrounds, classGold, tools: { artisan: ARTISAN, gaming: GAMING, instrument: INSTRUMENT, other: OTHER } })
	);
	console.log('origins', Object.keys(backgrounds).length, 'backgrounds');
}

// ======================================================================================
// ---------- SUBCLASS DATABASE (owner: subclasses agent) -> src/lib/data/db/subclasses-xphb.json ----------
// Sources: data/phb2024/classes/subclasses.json (names/levels/summaries written from memory by an earlier agent,
// see its meta.dataGaps -> verified:false), data/tce/subclasses.json (extracted from the book -> verified:true),
// and an inline XGE table below (the XGE markdown only has one-line blurbs -> verified:false, written from memory).
// Output ids equal the app's Subclass ids (src/lib/data/content.ts). Schema: data/RULES-DSL.md "Subclass database".
{
	const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-');
	const short = (s, n = 150) => {
		const t = clean(s);
		return t.length > n ? t.slice(0, n - 1).trimEnd() + '…' : t;
	};
	const rows = [];

	// Circle of the Land: spells depend on the land type chosen at level 3 (choice id "druid.land-type").
	const LAND = {
		arid: [[3, ['Blur', 'Burning Hands', 'Fire Bolt']], [5, ['Fireball']], [7, ['Blight']], [9, ['Wall of Stone']]],
		polar: [[3, ['Fog Cloud', 'Hold Person', 'Ray of Frost']], [5, ['Sleet Storm']], [7, ['Ice Storm']], [9, ['Cone of Cold']]],
		temperate: [[3, ['Misty Step', 'Shocking Grasp', 'Sleep']], [5, ['Lightning Bolt']], [7, ['Freedom of Movement']], [9, ['Tree Stride']]],
		tropical: [[3, ['Acid Splash', 'Ray of Sickness', 'Web']], [5, ['Stinking Cloud']], [7, ['Polymorph']], [9, ['Insect Plague']]]
	};
	const P = (type, kind, value, level) => ({ level, type, kind, value });
	const NOTE = (level, text) => ({ level, type: 'note', text });
	// Effects the sheet could apply (proficiencies, HP, AC). Read-only hints for the effects agent.
	const EFFECTS = {
		'phb2024-cleric-life-domain': [P('proficiency', 'armor', 'Heavy armor', 3)],
		'phb2024-cleric-war-domain': [P('proficiency', 'weapon', 'Martial weapons', 3), P('proficiency', 'armor', 'Heavy armor', 3)],
		'phb2024-bard-college-of-valor': [P('proficiency', 'armor', 'Medium armor', 3), P('proficiency', 'armor', 'Shields', 3), P('proficiency', 'weapon', 'Martial weapons', 3)],
		'phb2024-bard-college-of-lore': [NOTE(3, 'Bonus Proficiencies: 3 skills of your choice')],
		'phb2024-sorcerer-draconic-sorcery': [
			{ level: 3, type: 'stat', target: 'hp-per-level', value: 1 },
			{ level: 3, type: 'ac-formula', base: 10, add: ['dex', 'cha'], noArmor: true }
		],
		'phb2024-rogue-assassin': [P('proficiency', 'tool', "Disguise Kit", 3), P('proficiency', 'tool', "Poisoner's Kit", 3)],
		'phb2024-fighter-eldritch-knight': [NOTE(3, 'Third-caster: Intelligence spellcasting from the Wizard list')],
		'phb2024-rogue-arcane-trickster': [NOTE(3, 'Third-caster: Intelligence spellcasting from the Wizard list')],
		'phb2024-monk-warrior-of-shadow': [NOTE(3, 'Darkvision 60 ft (or +60 ft) from Shadow Arts')],
		'forge-domain-xge': [P('proficiency', 'armor', 'Heavy armor', 1), P('proficiency', 'tool', "Smith's tools", 1)],
		'order-domain-tce': [P('proficiency', 'armor', 'Heavy armor', 1)],
		'twilight-domain-tce': [P('proficiency', 'weapon', 'Martial weapons', 1), P('proficiency', 'armor', 'Heavy armor', 1)],
		'college-of-swords-xge': [P('proficiency', 'armor', 'Medium armor', 3), P('proficiency', 'weapon', 'Scimitar', 3)],
		'the-hexblade-xge': [P('proficiency', 'armor', 'Medium armor', 1), P('proficiency', 'armor', 'Shields', 1), P('proficiency', 'weapon', 'Martial weapons', 1)],
		'rune-knight-tce': [P('proficiency', 'tool', "Smith's tools", 3)],
		'cavalier-xge': [P('proficiency', 'tool', 'Land vehicles', 3)],
		'divine-soul-xge': [NOTE(1, 'Divine Magic: may choose from the Cleric spell list')],
		'alchemist-tce': [P('proficiency', 'tool', "Alchemist's supplies", 3)],
		'artillerist-tce': [P('proficiency', 'tool', "Woodcarver's tools", 3)],
		'battle-smith-tce': [P('proficiency', 'tool', "Smith's tools", 3)],
		'armorer-tce': [P('proficiency', 'tool', "Smith's tools", 3), P('proficiency', 'armor', 'Heavy armor', 3)]
	};
	for (const k of Object.keys(EFFECTS)) if (!EFFECTS[k].length) delete EFFECTS[k];

	// --- PHB 2024 (48) ---
	for (const e of load('data/phb2024/classes/subclasses.json')) {
		const classId = e.classId.replace(/-xphb$/, '');
		const id = `phb2024-${classId}-${slug(e.name)}`;
		const row = {
			id, name: e.name, classId, sourceId: 'phb2024', level: e.level, verified: false,
			summary: short(e.summary),
			features: e.features.map((f) => ({ level: f.level, name: f.name, summary: short(f.summary) })),
			grantedSpells: (e.grantedSpells ?? []).map((g) => ({ level: g.level, spells: g.spells }))
		};
		if (id === 'phb2024-druid-circle-of-the-land') {
			row.landSpells = Object.fromEntries(Object.entries(LAND).map(([k, v]) => [k, v.map(([level, spells]) => ({ level, spells }))]));
			row.choices = [{
				id: 'druid.land-type', classId: 'druid', subclassId: id, level: 3, label: 'Land Type', kind: 'option',
				options: [
					{ id: 'arid', label: 'Arid', note: 'Blur, Burning Hands, Fire Bolt, Fireball, Blight, Wall of Stone' },
					{ id: 'polar', label: 'Polar', note: 'Fog Cloud, Hold Person, Ray of Frost, Sleet Storm, Ice Storm, Cone of Cold' },
					{ id: 'temperate', label: 'Temperate', note: 'Misty Step, Shocking Grasp, Sleep, Lightning Bolt, Freedom of Movement, Tree Stride' },
					{ id: 'tropical', label: 'Tropical', note: 'Acid Splash, Ray of Sickness, Web, Stinking Cloud, Polymorph, Insect Plague' }
				]
			}];
			row.summary = 'Primal magic of a chosen land type (arid, polar, temperate, tropical) grants extra always-prepared spells.';
		}
		if (id === 'phb2024-druid-circle-of-the-stars') row.grantedSpells = [{ level: 3, spells: ['Guidance', 'Guiding Bolt'] }];
		if (id === 'phb2024-rogue-arcane-trickster') row.grantedSpells = [{ level: 3, spells: ['Mage Hand'] }];
		rows.push(row);
	}

	// --- TCE (30, from the book data; only class-level spell tables are always-prepared) ---
	for (const e of load('data/tce/subclasses.json')) {
		const gs = (e.grantedSpells ?? []).filter((g) => g.levelType === 'class' && !g.group);
		rows.push({
			id: e.id, name: e.name, classId: e.classId, sourceId: 'tce', level: e.level, verified: true,
			summary: short(e.summary),
			features: e.features.map((f) => ({ level: f.level, name: f.name, summary: short(f.summary) })),
			grantedSpells: gs.map((g) => ({ level: g.level, spells: g.spells }))
		});
	}

	// --- XGE (31): "level|Feature|summary" (verified:false, from memory; the XGE markdown has no feature text) ---
	const XGE = {
		'path-of-the-ancestral-guardian-xge': ['3|Ancestral Protectors|Spectral warriors hinder a creature you hit while raging.', '6|Spirit Shield|Reduce damage to a nearby ally while raging.', '10|Consult the Spirits|Cast Augury or Clairvoyance once per rest.', '14|Vengeful Ancestors|Spirit Shield reflects the prevented damage.'],
		'path-of-the-storm-herald-xge': ['3|Storm Aura|Desert, sea, or tundra aura with an effect each rage.', '6|Storm Soul|Resistance and a minor utility effect by environment.', '10|Shielding Storm|Allies in your aura share your resistance.', '14|Raging Storm|Powerful reaction/strike effect by environment.'],
		'path-of-the-zealot-xge': ['3|Divine Fury|Extra radiant/necrotic damage on your first hit each turn while raging.', '3|Warrior of the Gods|Pool of d12s that heals you as a Bonus Action.', '6|Fanatical Focus|Reroll a failed save once per rage.', '10|Zealous Presence|Bonus Action: allies gain Advantage on attacks and saves.', '14|Rage Beyond Death|Stay conscious at 0 HP while raging.'],
		'college-of-glamour-xge': ['3|Mantle of Inspiration|Grant temp HP and a free move with Bardic Inspiration.', '3|Enthralling Performance|Charm listeners after a short performance.', '6|Mantle of Majesty|Cast Command as a Bonus Action each turn for 1 minute.', '14|Unbreakable Majesty|Foes must save or be unable to attack you.'],
		'college-of-swords-xge': ['3|Bonus Proficiencies|Medium armor and scimitar; weapon as spell focus.', '3|Fighting Style|Dueling or Two-Weapon Fighting.', '3|Blade Flourish|Spend Bardic Inspiration for Defensive, Slashing, or Mobile flourishes.', '6|Extra Attack|Attack twice with the Attack action.', '14|Master\'s Flourish|Roll a d6 instead of spending Bardic Inspiration on a flourish.'],
		'college-of-whispers-xge': ['3|Psychic Blades|Spend Bardic Inspiration for extra psychic damage on a hit.', '3|Words of Terror|Frighten a creature after a minute of conversation.', '6|Mantle of Whispers|Capture a dying humanoid\'s shadow to impersonate it.', '14|Shadow Lore|Charm a creature that believes you hold its secrets.'],
		'forge-domain-xge': ['1|Bonus Proficiencies|Heavy armor and smith\'s tools.', '1|Blessing of the Forge|Make a weapon or armor +1 after a Long Rest.', '2|Channel Divinity: Artisan\'s Blessing|Craft a metal item in an hour.', '6|Soul of the Forge|Fire resistance and +1 AC in heavy armor.', '8|Divine Strike|Extra fire damage with weapon hits.', '17|Saint of Forge and Fire|Immunity to fire and nonmagical weapon resistance in heavy armor.'],
		'grave-domain-xge': ['1|Circle of Mortality|Maximize healing on creatures at 0 HP; Spare the Dying as a Bonus Action.', '1|Eyes of the Grave|Detect undead nearby.', '2|Channel Divinity: Path to the Grave|Curse a creature to take extra damage.', '6|Sentinel at Death\'s Door|Turn a critical hit against an ally into a normal hit.', '8|Potent Spellcasting|Add Wisdom modifier to cleric cantrip damage.', '17|Keeper of Souls|Regain HP when a nearby enemy dies.'],
		'circle-of-dreams-xge': ['2|Balm of the Summer Court|Pool of d6s to heal allies and grant temp HP.', '6|Hearth of Moonlight and Shadow|Rests are protected from view and sound.', '10|Hidden Paths|Teleport yourself or an ally short distances.', '14|Walker in Dreams|Cast Dream, Scrying, or Teleportation Circle after a Short Rest.'],
		'circle-of-the-shepherd-xge': ['2|Speech of the Woods|Speak with beasts; learn Sylvan.', '2|Spirit Totem|Conjure a Bear, Hawk, or Unicorn spirit aura.', '6|Mighty Summoner|Summoned beasts and fey are tougher and hit as magic.', '10|Guardian Spirit|Summoned creatures heal when they end turns in your aura.', '14|Faithful Summons|Summon beasts when you drop to 0 HP.'],
		'arcane-archer-xge': ['3|Arcane Archer Lore|Gain Arcana or Nature plus Prestidigitation or Druidcraft.', '3|Arcane Shot|Choose two arcane shot options; use them twice per rest.', '7|Magic Arrow|Arrows count as magical.', '7|Curving Shot|Redirect a missed arrow shot.', '15|Ever-Ready Shot|Regain an Arcane Shot use when you roll initiative.', '18|Improved Shots|Arcane shot damage increases.'],
		'cavalier-xge': ['3|Bonus Proficiency|Animal Handling, History, Insight, Performance, or Persuasion, or a language.', '3|Born to the Saddle|Mount advantages and easy mounting.', '3|Unwavering Mark|Mark a foe and punish it for attacking others.', '7|Warding Maneuver|Add d8 to an ally\'s AC with a reaction.', '10|Hold the Line|Opportunity attacks stop foes\' movement.', '15|Ferocious Charger|Knock prone with a charge.', '18|Vigilant Defender|An extra reaction each turn for opportunity attacks.'],
		'samurai-xge': ['3|Bonus Proficiency|Skill or language proficiency.', '3|Fighting Spirit|Bonus Action for Advantage and temp HP.', '7|Elegant Courtier|Add Wisdom to Persuasion; Wisdom save proficiency.', '10|Tireless Spirit|Regain Fighting Spirit uses when rolling initiative.', '15|Rapid Strike|Trade Advantage for an extra weapon attack.', '18|Strength Before Death|Take an extra turn when reduced to 0 HP.'],
		'way-of-the-drunken-master-xge': ['3|Bonus Proficiencies|Performance and brewer\'s supplies.', '3|Drunken Technique|Flurry of Blows grants Disengage and extra speed.', '6|Tipsy Sway|Stand up cheaply; redirect a missed attack.', '11|Drunkard\'s Luck|Spend Ki to cancel Disadvantage.', '17|Intoxicated Frenzy|Flurry of Blows can hit up to five targets.'],
		'way-of-the-kensei-xge': ['3|Path of the Kensei|Kensei weapons gain Ki-fueled benefits; tool proficiency.', '6|One with the Blade|Kensei weapons count as magical; Deft Strike for extra damage.', '11|Sharpen the Blade|Spend Ki to give a weapon a bonus to attack and damage.', '17|Unerring Accuracy|Reroll a missed monk weapon attack once per turn.'],
		'way-of-the-sun-soul-xge': ['3|Radiant Sun Bolt|Ranged radiant spell attack; Ki for extra bolts.', '6|Searing Arc Strike|Cast Burning Hands as a Bonus Action with Ki.', '11|Searing Sunburst|Cast an exploding radiant sphere with Ki.', '17|Sun Shield|Emit light and deal radiant damage to attackers.'],
		'oath-of-conquest-xge': ['3|Channel Divinity: Conquering Presence|Frighten creatures near you.', '3|Channel Divinity: Guided Strike|+10 to an attack roll.', '7|Aura of Conquest|Frightened creatures have speed 0 and take psychic damage.', '15|Scornful Rebuke|Attackers take psychic damage.', '20|Invincible Conqueror|Gain resistances, extra attack, and crits on 19-20.'],
		'oath-of-redemption-xge': ['3|Channel Divinity: Emissary of Peace|+5 to Persuasion checks.', '3|Channel Divinity: Rebuke the Violent|Reflect damage dealt to others.', '7|Aura of the Guardian|Take damage in place of a nearby ally.', '15|Protective Spirit|Regain HP each turn when bloodied.', '20|Emissary of Redemption|Resistance to all damage and reflect attackers\' damage.'],
		'gloom-stalker-xge': ['3|Gloom Stalker Magic|Always-prepared spells such as Disguise Self.', '3|Dread Ambusher|Initiative bonus and an extra first-turn attack.', '3|Umbral Sight|Darkvision; invisible to darkvision creatures.', '7|Iron Mind|Proficiency in Wisdom saves (or Int/Cha).', '11|Stalker\'s Flurry|Extra attack after a miss.', '15|Shadowy Dodge|Reaction to impose Disadvantage on an attack against you.'],
		'horizon-walker-xge': ['3|Horizon Walker Magic|Always-prepared planar spells.', '3|Detect Portal|Sense portals nearby.', '3|Planar Warrior|Bonus Action to deal extra force damage.', '7|Ethereal Step|Cast Etherealness briefly.', '11|Distant Strike|Teleport between attacks.', '15|Spectral Defense|Resistance to all damage as a reaction.'],
		'monster-slayer-xge': ['3|Monster Slayer Magic|Always-prepared anti-monster spells.', '3|Hunter\'s Sense|Learn a creature\'s vulnerabilities and resistances.', '3|Slayer\'s Prey|Mark a creature for extra damage.', '7|Supernatural Defense|Bonus to saves and grapple escapes against your prey.', '11|Magic-User\'s Nemesis|Reaction to foil a spellcaster.', '15|Slayer\'s Counter|Reaction attack when your prey forces a save.'],
		'inquisitive-xge': ['3|Ear for Deceit|Treat low Insight rolls as at least 8.', '3|Eye for Detail|Bonus Action Perception or Investigation.', '3|Insightful Fighting|Bonus Action to gain Sneak Attack without Advantage.', '9|Steady Eye|Advantage on Perception/Investigation when still.', '13|Unerring Eye|Sense illusions and shapechangers.', '17|Eye for Weakness|Extra Sneak Attack damage on insight targets.'],
		'mastermind-xge': ['3|Master of Intrigue|Disguise kit, languages, and mimicry.', '3|Master of Tactics|Help action at range.', '9|Insightful Manipulator|Learn a creature\'s capabilities relative to yours.', '13|Misdirection|Redirect attacks to a nearby creature.', '17|Soul of Deceit|Immune to mind reading; lie undetectably.'],
		'scout-xge': ['3|Skirmisher|Move without provoking when an enemy ends turn near you.', '3|Survivalist|Expertise in Nature and Survival.', '9|Superior Mobility|Speed increases by 10 feet.', '13|Ambush Master|Advantage on initiative; ally gains first-hit bonus.', '17|Sudden Strike|Extra attack with Sneak Attack.'],
		'swashbuckler-xge': ['3|Fancy Footwork|Melee target cannot make opportunity attacks against you.', '3|Rakish Audacity|Add Charisma to initiative; Sneak Attack in one-on-one fights.', '9|Panache|Charm or goad creatures with Persuasion.', '13|Elegant Maneuver|Bonus Action for Advantage on Acrobatics or Athletics.', '17|Master Duelist|Reroll a missed attack once per rest.'],
		'divine-soul-xge': ['1|Divine Magic|Choose spells from the Cleric list too; affinity spell.', '1|Favored by the Gods|Add 2d4 to a failed save or attack.', '6|Empowered Healing|Reroll healing dice by spending Sorcery Points.', '14|Otherworldly Wings|Gain a flying speed.', '18|Unearthly Recovery|Regain half HP as a Bonus Action.'],
		'shadow-magic-xge': ['1|Eyes of the Dark|Darkvision 120 ft; cast Darkness with Sorcery Points.', '1|Strength of the Grave|Stay at 1 HP once per rest.', '6|Hound of Ill Omen|Summon a hound that hunts a target.', '14|Shadow Walk|Teleport between dim areas.', '18|Umbral Form|Become incorporeal shadow.'],
		'storm-sorcery-xge': ['1|Wind Speaker|Speak Primordial.', '1|Tempestuous Magic|Fly 10 ft before or after casting a spell.', '6|Heart of the Storm|Resistance and damage burst when casting.', '6|Storm Guide|Control rain and wind nearby.', '14|Storm\'s Fury|Reaction lightning damage and push.', '18|Wind Soul|Immunity to lightning/thunder; flying speed.'],
		'the-celestial-xge': ['1|Bonus Cantrips|Gain Light and Sacred Flame.', '1|Healing Light|Pool of d6s to heal as a Bonus Action.', '6|Radiant Soul|Radiant/fire resistance and Charisma damage bonus.', '10|Celestial Resilience|Temp HP for you and allies after a rest.', '14|Searing Vengeance|Burst of radiant damage when dying.'],
		'the-hexblade-xge': ['1|Hexblade\'s Curse|Bonus Action curse: extra damage, crit on 19-20, and healing.', '1|Hex Warrior|Medium armor, shields, martial weapons; Charisma for a bonded weapon.', '6|Accursed Specter|Raise a slain humanoid as a specter.', '10|Armor of Hexes|Cursed target misses on a 4+ 50% of the time.', '14|Master of Hexes|Move your curse to a new target.'],
		'war-magic-xge': ['2|Arcane Deflection|Reaction: +2 AC or +4 to a save.', '2|Tactical Wit|Add Intelligence modifier to initiative.', '6|Power Surge|Store surge dice and spend them to deal force damage.', '10|Durable Magic|+2 AC and saves while concentrating.', '14|Deflecting Shroud|Force damage to nearby creatures when using Deflection.']
	};
	const XGE_SPELLS = {
		'forge-domain-xge': [[1, ['Identify', 'Searing Smite']], [3, ['Heat Metal', 'Magic Weapon']], [5, ['Elemental Weapon', 'Protection from Energy']], [7, ['Fabricate', 'Wall of Fire']], [9, ['Animate Objects', 'Creation']]],
		'grave-domain-xge': [[1, ['Bane', 'False Life']], [3, ['Gentle Repose', 'Ray of Enfeeblement']], [5, ['Revivify', 'Vampiric Touch']], [7, ['Blight', 'Death Ward']], [9, ['Antilife Shell', 'Raise Dead']]],
		'oath-of-conquest-xge': [[3, ['Armor of Agathys', 'Command']], [5, ['Hold Person', 'Spiritual Weapon']], [9, ['Bestow Curse', 'Fear']], [13, ['Dominate Beast', 'Stoneskin']], [17, ['Cloudkill', 'Dominate Person']]],
		'oath-of-redemption-xge': [[3, ['Sanctuary', 'Sleep']], [5, ['Calm Emotions', 'Hold Person']], [9, ['Counterspell', 'Hypnotic Pattern']], [13, ["Otiluke's Resilient Sphere", 'Stoneskin']], [17, ['Hold Monster', 'Wall of Force']]],
		'gloom-stalker-xge': [[3, ['Disguise Self']], [5, ['Rope Trick']], [9, ['Fear']], [13, ['Greater Invisibility']], [17, ['Seeming']]],
		'horizon-walker-xge': [[3, ['Protection from Evil and Good']], [5, ['Misty Step']], [9, ['Haste']], [13, ['Banishment']], [17, ['Teleportation Circle']]],
		'monster-slayer-xge': [[3, ['Protection from Evil and Good']], [5, ['Zone of Truth']], [9, ['Magic Circle']], [13, ['Banishment']], [17, ['Hold Monster']]]
	};
	for (const e of load('data/xge/subclasses.json')) {
		const feats = XGE[e.id];
		if (!feats) throw new Error('XGE subclass without feature table: ' + e.id);
		rows.push({
			id: e.id, name: e.name, classId: e.classId, sourceId: 'xge', level: e.level, verified: false,
			summary: short(e.summary),
			features: feats.map((s) => { const [l, n, d] = s.split('|'); return { level: Number(l), name: n, summary: d }; }),
			grantedSpells: (XGE_SPELLS[e.id] ?? []).map(([level, spells]) => ({ level, spells }))
		});
	}
	for (const r of rows) {
		const fx = EFFECTS[r.id];
		if (fx) r.effects = fx;
		r.features.sort((a, b) => a.level - b.level);
	}
	writeFileSync(
		'src/lib/data/db/subclasses-xphb.json',
		JSON.stringify({
			meta: {
				note: 'Subclass features/spells per level for PHB 2024, XGE and TCE. verified:false = names/levels/summaries written from memory (the repo books lack that text).',
				count: rows.length
			},
			subclasses: rows
		})
	);
	console.log('subclasses-xphb', rows.length);
}

// ---------- Slim feat data for the ASI system (no verbatim book text) ----------
{
	const short = (t, n = 170) => {
		const c = clean(t ?? '');
		return c.length > n ? c.slice(0, n - 1).trimEnd() + '…' : c;
	};
	const asiFeats = load('data/phb2024/feats/feats.json')
		.filter((f) => f.category === 'general' || f.category === 'epic-boon')
		.map((f) => ({
			id: f.id,
			name: f.name,
			category: f.category,
			prerequisite: f.prerequisite,
			abilityIncrease: f.abilityIncrease,
			repeatable: !!f.repeatable,
			benefits: (f.benefits ?? []).map((b) => ({ name: b.name, summary: short(b.summary) }))
		}));
	// prerequisite.text is a short phrase; drop anything long just in case
	for (const f of asiFeats) if (f.prerequisite?.text && f.prerequisite.text.length > 120) f.prerequisite.text = short(f.prerequisite.text, 120);
	writeFileSync('src/lib/data/db/asi-feats.json', JSON.stringify(asiFeats));
	console.log('asi feats', asiFeats.length);
}
