<script lang="ts">
	import { page } from '$app/state';
	import { replaceState } from '$app/navigation';
	import { store } from '../../lib/store.svelte';
	import {
		ABILITIES,
		BACKGROUNDS,
		CLASSES,
		SKILLS,
		SOURCES,
		SPECIES,
		SUBCLASSES,
		sourceName
	} from '../../lib/data/content';
	import {
		BACKGROUND_DESC,
		CLASS_DESC,
		SPECIES_DESC,
		SUBCLASS_DESC
	} from '../../lib/data/descriptions';
	import { SPELL_DB, DAMAGE_TYPES, SPELL_SCHOOLS, rollChips } from '../../lib/data/spellDb';
	import { FEATS } from '../../lib/data/featDb';
	import { ITEMS, ITEM_CATEGORIES, formatCost, itemSummary } from '../../lib/data/items';
	import { ACTIONS, CONDITIONS, GLOSSARY, MAGIC_ITEMS, DOWNTIME } from '../../lib/data/refDb';
	import { CLASS_PATH, UI_PATH } from '../../lib/data/uiIcons';
	import { DAMAGE_RULES, DAMAGE_TYPE_DEFS } from '../../lib/data/damageTypes';
	import { resistanceSources } from '../../lib/rules/choices';
	import ClassTable from '../../lib/components/ClassTable.svelte';
	import Svg from '../../lib/components/Svg.svelte';

	type Tab =
		| 'species'
		| 'backgrounds'
		| 'classes'
		| 'subclasses'
		| 'feats'
		| 'spells'
		| 'items'
		| 'magic'
		| 'actions'
		| 'conditions'
		| 'damage'
		| 'rules'
		| 'downtime'
		| 'skills';
	const TABS: { id: Tab; label: string; icon: string }[] = [
		{ id: 'classes', label: 'Classes', icon: CLASS_PATH.Fighter },
		{ id: 'subclasses', label: 'Subclasses', icon: CLASS_PATH.Paladin },
		{ id: 'species', label: 'Species', icon: UI_PATH.people },
		{ id: 'backgrounds', label: 'Backgrounds', icon: UI_PATH.scroll },
		{ id: 'feats', label: 'Feats', icon: UI_PATH.star },
		{ id: 'spells', label: 'Spells', icon: UI_PATH.spark },
		{ id: 'items', label: 'Items', icon: UI_PATH.dice },
		{ id: 'magic', label: 'Magic Items', icon: CLASS_PATH.Artificer },
		{ id: 'actions', label: 'Actions', icon: UI_PATH.bolt },
		{ id: 'conditions', label: 'Conditions', icon: UI_PATH.heart },
		{ id: 'damage', label: 'Damage Types', icon: UI_PATH.bolt },
		{ id: 'rules', label: 'Rules', icon: UI_PATH.pen },
		{ id: 'downtime', label: 'Downtime', icon: UI_PATH.boot },
		{ id: 'skills', label: 'Skills', icon: UI_PATH.check }
	];

	interface Entry {
		id: string;
		name: string;
		sourceId: string;
		icon: string;
		desc: string;
		facts: [string, string][];
		filter: Record<string, string>;
		list?: string[]; // bullet lines (benefits, features, effects)
		listTitle?: string;
	}
	const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
	const className = (id: string) => CLASSES.find((k) => k.id === id)?.name ?? cap(id);
	const SRC: Record<string, string> = { phb2024: 'PHB 2024', xge: 'XGE', tce: 'TCE' };
	const src = (id: string) => SRC[id] ?? id;

	const DATA: Record<Tab, Entry[]> = {
		species: SPECIES.map((s) => ({
			id: s.id,
			name: s.name,
			sourceId: s.sourceId,
			icon: UI_PATH.people,
			desc: SPECIES_DESC[s.id] ?? '',
			facts: [
				['Size', s.size],
				['Speed', `${s.speed} ft`],
				['Source', src(s.sourceId)]
			],
			filter: { size: s.size }
		})),
		backgrounds: BACKGROUNDS.map((b) => ({
			id: b.id,
			name: b.name,
			sourceId: b.sourceId,
			icon: UI_PATH.scroll,
			desc: BACKGROUND_DESC[b.id] ?? '',
			facts: [
				['Ability scores', b.abilities.join(', ').toUpperCase()],
				['Skills', b.skills.map((x) => SKILLS.find((s) => s.id === x)?.name ?? x).join(', ')],
				['Origin feat', b.feat],
				['Source', src(b.sourceId)]
			],
			filter: { ability: b.abilities.join(',') }
		})),
		classes: CLASSES.map((k) => ({
			id: k.id,
			name: k.name,
			sourceId: k.sourceId,
			icon: CLASS_PATH[k.name] ?? UI_PATH.people,
			desc: CLASS_DESC[k.id] ?? '',
			facts: [
				['Hit die', `d${k.hitDie}`],
				['Saving throws', k.saves.join(', ').toUpperCase()],
				['Skills', `Choose ${k.skillChoices}`],
				[
					'Spellcasting',
					k.caster === 'none'
						? 'None'
						: `${cap(k.caster)} caster (${k.spellAbility?.toUpperCase()})`
				],
				['Source', src(k.sourceId)]
			],
			filter: { caster: k.caster }
		})),
		subclasses: SUBCLASSES.map((s) => ({
			id: s.id,
			name: s.name,
			sourceId: s.sourceId,
			icon: CLASS_PATH[className(s.classId)] ?? UI_PATH.people,
			desc: SUBCLASS_DESC[s.name] ?? s.summary ?? '',
			facts: [
				['Class', className(s.classId)],
				['Chosen at level', String(s.level)],
				['Source', src(s.sourceId)]
			],
			filter: { class: s.classId },
			list: (s.features ?? []).map((f) => `Level ${f.level}: ${f.name}`),
			listTitle: 'Features'
		})),
		feats: FEATS.map((f) => ({
			id: f.id,
			name: f.name,
			sourceId: f.sourceId,
			icon: UI_PATH.star,
			desc: f.desc,
			facts: [
				['Category', cap(f.category.replace('-', ' '))],
				...(f.prerequisite ? [['Prerequisite', f.prerequisite] as [string, string]] : []),
				...(f.abilityIncrease ? [['Ability increase', f.abilityIncrease] as [string, string]] : []),
				['Repeatable', f.repeatable ? 'Yes' : 'No'],
				['Source', src(f.sourceId)]
			],
			filter: { category: f.category },
			list: f.benefits,
			listTitle: 'Benefits'
		})),
		spells: SPELL_DB.map((s) => ({
			id: s.id,
			name: s.name,
			sourceId: s.sourceId,
			icon: UI_PATH.spark,
			desc: s.desc,
			facts: [
				['Level', s.level === 0 ? 'Cantrip' : String(s.level)],
				['School', s.school],
				['Casting time', s.time],
				['Range', s.range],
				['Duration', s.duration],
				['Components', s.components + (s.material ? ` (${s.material})` : '')],
				['Classes', s.classes.map(cap).join(', ')],
				...(rollChips(s).length ? [['Rolls', rollChips(s).join(' · ')] as [string, string]] : []),
				['Source', src(s.sourceId)]
			],
			filter: {
				level: String(s.level),
				class: s.classes.join(','),
				school: s.school,
				damage: s.damage.map((d) => d.type).join(','),
				conc: s.concentration ? 'yes' : 'no',
				ritual: s.ritual ? 'yes' : 'no'
			}
		})),
		items: ITEMS.map((i) => ({
			id: i.id,
			name: i.name,
			sourceId: 'phb2024',
			icon: UI_PATH.dice,
			desc:
				itemSummary(i) ||
				`${ITEM_CATEGORIES.find((c) => c.id === i.category)?.label ?? ''} from the 2024 equipment list.`,
			facts: [
				['Type', ITEM_CATEGORIES.find((c) => c.id === i.category)?.label ?? i.category],
				['Cost', formatCost(i.cost)],
				['Weight', `${i.weight} lb`],
				...(i.weaponClass
					? [
							['Weapon', `${cap(i.weaponClass)} ${i.ranged ? 'ranged' : 'melee'}`] as [
								string,
								string
							]
						]
					: []),
				...(i.props?.length ? [['Properties', i.props.join(', ')] as [string, string]] : []),
				['Source', 'PHB 2024']
			],
			filter: {
				category: i.category,
				wclass: i.weaponClass ?? '',
				ranged: i.ranged ? 'ranged' : i.category === 'weapon' ? 'melee' : ''
			}
		})),
		magic: MAGIC_ITEMS.map((m) => ({
			id: m.id,
			name: m.name,
			sourceId: m.sourceId,
			icon: CLASS_PATH.Artificer,
			desc: m.desc,
			facts: [
				...(m.type ? [['Type', cap(m.type)] as [string, string]] : []),
				...(m.rarity ? [['Rarity', cap(m.rarity)] as [string, string]] : []),
				...(m.attunement ? [['Attunement', m.attunement] as [string, string]] : []),
				['Source', src(m.sourceId)]
			],
			filter: { rarity: m.rarity ?? '' }
		})),
		actions: ACTIONS.map((a) => ({
			id: a.id,
			name: a.name,
			sourceId: a.sourceId,
			icon: UI_PATH.bolt,
			desc: a.desc,
			facts: [
				['Takes', cap(a.time)],
				['Category', cap(a.category.replace('-', ' '))],
				['Source', src(a.sourceId)]
			],
			filter: { time: a.time }
		})),
		conditions: CONDITIONS.map((c) => ({
			id: c.id,
			name: c.name,
			sourceId: c.sourceId,
			icon: UI_PATH.heart,
			desc: c.desc,
			facts: [
				['Type', cap(c.type)],
				['Source', src(c.sourceId)]
			],
			filter: { type: c.type },
			list: c.effects,
			listTitle: 'Effects'
		})),
		damage: DAMAGE_TYPE_DEFS.map((t) => {
			const spells = SPELL_DB.filter((sp) => sp.damage.some((d) => d.type === t.name));
			const sources = resistanceSources(t.name);
			return {
				id: t.id,
				name: `${t.name} damage`,
				sourceId: 'phb2024',
				icon: UI_PATH.bolt,
				desc: `${t.examples}. ${DAMAGE_RULES.intro}`,
				facts: [
					['Examples', t.examples],
					['Resistance', DAMAGE_RULES.resistance],
					['Vulnerability', DAMAGE_RULES.vulnerability],
					['Immunity', DAMAGE_RULES.immunity],
					['Spells that deal it', String(spells.length)],
					['Source', 'PHB 2024']
				] as [string, string][],
				filter: {},
				list: [
					...(sources.length ? [`Resistance from: ${sources.join('; ')}`] : []),
					...(spells.length
						? [
								`Spells: ${spells
									.slice(0, 12)
									.map((sp) => sp.name)
									.join(', ')}${spells.length > 12 ? `, and ${spells.length - 12} more` : ''}`
							]
						: [])
				],
				listTitle: 'In this app'
			};
		}),
		rules: GLOSSARY.map((g) => ({
			id: g.id,
			name: g.name,
			sourceId: g.sourceId,
			icon: UI_PATH.pen,
			desc: g.desc,
			facts: [['Source', src(g.sourceId)]],
			filter: {}
		})),
		downtime: DOWNTIME.map((d) => ({
			id: d.id,
			name: d.name,
			sourceId: d.sourceId,
			icon: UI_PATH.boot,
			desc: d.desc,
			facts: [
				...(d.time ? [['Time', d.time] as [string, string]] : []),
				...(d.cost ? [['Cost', d.cost] as [string, string]] : []),
				['Source', src(d.sourceId)]
			],
			filter: {}
		})),
		skills: SKILLS.map((s) => ({
			id: s.id,
			name: s.name,
			sourceId: 'phb2024',
			icon: UI_PATH.check,
			desc: `A skill tied to ${ABILITIES.find((a) => a.key === s.ability)?.name}.`,
			facts: [
				['Ability', ABILITIES.find((a) => a.key === s.ability)?.name ?? s.ability],
				['Source', 'PHB 2024']
			],
			filter: { ability: s.ability }
		}))
	};

	// Local state is the source of truth (typing must not trigger a navigation); the URL mirrors it
	// via shallow routing so the page can still be shared.
	let params = $state<Record<string, string>>(Object.fromEntries(page.url.searchParams));
	const param = (k: string) => params[k] ?? '';
	const tab = $derived<Tab>(TABS.find((t) => t.id === param('tab'))?.id ?? 'classes');
	const q = $derived(param('q'));
	const sourceFilter = $derived(param('src'));
	const sel = $derived(param('sel'));

	function sync() {
		const qs = Object.entries(params)
			.filter(([, v]) => v)
			.map(([k, v]) => `${k}=${encodeURIComponent(v)}`)
			.join('&');
		// eslint-disable-next-line svelte/no-navigation-without-resolve
		void replaceState(page.url.pathname + (qs ? `?${qs}` : ''), {});
	}
	function set(patch: Record<string, string>, reset = false) {
		const next: Record<string, string> = reset ? { tab: params.tab ?? '' } : { ...params };
		for (const [k, v] of Object.entries(patch)) {
			if (v) next[k] = v;
			else delete next[k];
		}
		params = next;
		sync();
	}
	const setTab = (t: Tab) => {
		params = { tab: t };
		sync();
	};

	const results = $derived(
		DATA[tab]
			.filter((r) => {
				if (q && !r.name.toLowerCase().includes(q.toLowerCase())) return false;
				if (
					sourceFilter
						? r.sourceId !== sourceFilter
						: !store.settings.activeSources.includes(r.sourceId)
				)
					return false;
				const f = r.filter;
				const p = param;
				if (tab === 'spells') {
					if (p('level') && f.level !== p('level')) return false;
					if (p('class') && !f.class.split(',').includes(p('class'))) return false;
					if (p('school') && f.school !== p('school')) return false;
					if (p('damage') && !f.damage.split(',').includes(p('damage'))) return false;
					if (p('conc') && f.conc !== p('conc')) return false;
					if (p('ritual') && f.ritual !== p('ritual')) return false;
				}
				if (tab === 'items') {
					if (p('category') && f.category !== p('category')) return false;
					if (p('wclass') && f.wclass !== p('wclass')) return false;
					if (p('ranged') && f.ranged !== p('ranged')) return false;
				}
				if (tab === 'subclasses' && p('class') && f.class !== p('class')) return false;
				if (tab === 'classes' && p('caster') && f.caster !== p('caster')) return false;
				if (tab === 'species' && p('size') && f.size !== p('size')) return false;
				if (tab === 'backgrounds' && p('ability') && !f.ability.split(',').includes(p('ability')))
					return false;
				if (tab === 'skills' && p('ability') && f.ability !== p('ability')) return false;
				if (tab === 'feats' && p('category') && f.category !== p('category')) return false;
				if (tab === 'magic' && p('rarity') && f.rarity !== p('rarity')) return false;
				if (tab === 'actions' && p('time') && f.time !== p('time')) return false;
				if (tab === 'conditions' && p('type') && f.type !== p('type')) return false;
				return true;
			})
			.sort((a, b) =>
				tab === 'spells'
					? Number(a.filter.level) - Number(b.filter.level) || a.name.localeCompare(b.name)
					: a.name.localeCompare(b.name)
			)
	);
	const entry = $derived(results.find((r) => r.id === sel) ?? results[0]);
	const filtersActive = $derived(
		[
			'q',
			'src',
			'level',
			'school',
			'damage',
			'conc',
			'ritual',
			'class',
			'category',
			'wclass',
			'ranged',
			'caster',
			'size',
			'ability',
			'rarity',
			'time',
			'type'
		].some((k) => param(k))
	);
	const spellClassList = CLASSES.filter((k) => k.caster !== 'none');
	const sel_ = (e: Event) => (e.currentTarget as HTMLSelectElement).value;
	const selStyle =
		'min-height: 40px; padding: 0 10px; border-radius: 8px; background: #f6ebcd; color: #2b1a10; border: 1px solid #8a6a3c';
</script>

<main
	style="display: flex; flex-direction: column; gap: 20px; padding: 32px; max-width: 1180px; margin: 0 auto"
>
	<div
		style="display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 12px; border-bottom: 1px solid #b59a63"
	>
		<div
			role="tablist"
			aria-label="Codex categories"
			style="display: flex; flex-wrap: wrap; gap: 4px"
		>
			{#each TABS as t (t.id)}
				{@const on = t.id === tab}
				<button
					type="button"
					role="tab"
					aria-selected={on}
					aria-pressed={on}
					onclick={() => setTab(t.id)}
					style="min-height: 48px; padding: 0 18px; border: 0; border-bottom: 3px solid {on
						? '#7a1f17'
						: 'transparent'}; background: transparent; color: {on
						? '#2b1a10'
						: '#5c432d'}; font-weight: 600; display: flex; align-items: center; gap: 8px"
				>
					<Svg d={t.icon} />{t.label}
				</button>
			{/each}
		</div>
		<input
			type="search"
			aria-label="Search the codex"
			value={q}
			oninput={(e) => set({ q: e.currentTarget.value })}
			placeholder="Search…"
			style="min-height: 44px; margin-bottom: 8px; padding: 0 14px; border-radius: 8px; border: 1px solid #8a6a3c; background: #f6ebcd; color: #2b1a10"
		/>
	</div>

	<div
		role="group"
		aria-label="Filters"
		style="display: flex; flex-wrap: wrap; align-items: flex-end; gap: 12px; margin-top: -8px"
	>
		<label style="display: flex; flex-direction: column; font-size: 12px; color: #5c432d">
			Source
			<select value={sourceFilter} onchange={(e) => set({ src: sel_(e) })} style={selStyle}>
				<option value="">Active sources</option>
				{#each SOURCES as s (s.id)}<option value={s.id}>{s.name}</option>{/each}
			</select>
		</label>
		{#if tab === 'spells'}
			<label style="display: flex; flex-direction: column; font-size: 12px; color: #5c432d">
				Class
				<select value={param('class')} onchange={(e) => set({ class: sel_(e) })} style={selStyle}>
					<option value="">All classes</option>
					{#each spellClassList as k (k.id)}<option value={k.id}>{k.name}</option>{/each}
				</select>
			</label>
			<label style="display: flex; flex-direction: column; font-size: 12px; color: #5c432d">
				Level
				<select value={param('level')} onchange={(e) => set({ level: sel_(e) })} style={selStyle}>
					<option value="">All levels</option>
					{#each Array.from({ length: 10 }, (_, i) => i) as i (i)}<option value={String(i)}>
							{i === 0 ? 'Cantrip' : `Level ${i}`}
						</option>{/each}
				</select>
			</label>
			<label style="display: flex; flex-direction: column; font-size: 12px; color: #5c432d">
				School
				<select value={param('school')} onchange={(e) => set({ school: sel_(e) })} style={selStyle}>
					<option value="">Any</option>{#each SPELL_SCHOOLS as sc (sc)}<option>{sc}</option>{/each}
				</select>
			</label>
			<label style="display: flex; flex-direction: column; font-size: 12px; color: #5c432d">
				Damage type
				<select value={param('damage')} onchange={(e) => set({ damage: sel_(e) })} style={selStyle}>
					<option value="">Any</option>{#each DAMAGE_TYPES as d (d)}<option>{d}</option>{/each}
				</select>
			</label>
			<label style="display: flex; flex-direction: column; font-size: 12px; color: #5c432d">
				Concentration
				<select value={param('conc')} onchange={(e) => set({ conc: sel_(e) })} style={selStyle}>
					<option value="">Any</option><option value="yes">Yes</option><option value="no">
						No
					</option>
				</select>
			</label>
			<label style="display: flex; flex-direction: column; font-size: 12px; color: #5c432d">
				Ritual
				<select value={param('ritual')} onchange={(e) => set({ ritual: sel_(e) })} style={selStyle}>
					<option value="">Any</option><option value="yes">Yes</option><option value="no">
						No
					</option>
				</select>
			</label>
		{:else if tab === 'items'}
			<label style="display: flex; flex-direction: column; font-size: 12px; color: #5c432d">
				Category
				<select
					value={param('category')}
					onchange={(e) => set({ category: sel_(e), wclass: '', ranged: '' })}
					style={selStyle}
				>
					<option value="">All</option>{#each ITEM_CATEGORIES as k (k.id)}<option value={k.id}>
							{k.label}
						</option>{/each}
				</select>
			</label>
			{#if param('category') === 'weapon'}
				<label style="display: flex; flex-direction: column; font-size: 12px; color: #5c432d">
					Weapon type
					<select
						value={param('wclass')}
						onchange={(e) => set({ wclass: sel_(e) })}
						style={selStyle}
					>
						<option value="">Simple + Martial</option><option value="simple">Simple</option><option
							value="martial"
						>
							Martial
						</option>
					</select>
				</label>
				<label style="display: flex; flex-direction: column; font-size: 12px; color: #5c432d">
					Range
					<select
						value={param('ranged')}
						onchange={(e) => set({ ranged: sel_(e) })}
						style={selStyle}
					>
						<option value="">Melee + Ranged</option><option value="melee">Melee</option><option
							value="ranged"
						>
							Ranged
						</option>
					</select>
				</label>
			{/if}
		{:else if tab === 'subclasses'}
			<label style="display: flex; flex-direction: column; font-size: 12px; color: #5c432d">
				Class
				<select value={param('class')} onchange={(e) => set({ class: sel_(e) })} style={selStyle}>
					<option value="">All classes</option>{#each CLASSES as k (k.id)}<option value={k.id}>
							{k.name}
						</option>{/each}
				</select>
			</label>
		{:else if tab === 'classes'}
			<label style="display: flex; flex-direction: column; font-size: 12px; color: #5c432d">
				Spellcasting
				<select value={param('caster')} onchange={(e) => set({ caster: sel_(e) })} style={selStyle}>
					<option value="">Any</option><option value="none">Non-caster</option><option value="full">
						Full caster
					</option><option value="half">Half caster</option><option value="pact">
						Pact caster
					</option>
				</select>
			</label>
		{:else if tab === 'species'}
			<label style="display: flex; flex-direction: column; font-size: 12px; color: #5c432d">
				Size
				<select value={param('size')} onchange={(e) => set({ size: sel_(e) })} style={selStyle}>
					<option value="">Any</option><option>Small</option><option>Medium</option>
				</select>
			</label>
		{:else if tab === 'feats'}
			<label style="display: flex; flex-direction: column; font-size: 12px; color: #5c432d">
				Category
				<select
					value={param('category')}
					onchange={(e) => set({ category: sel_(e) })}
					style={selStyle}
				>
					<option value="">All</option><option value="origin">Origin</option><option
						value="general"
					>
						General
					</option><option value="fighting-style">Fighting Style</option><option value="epic-boon">
						Epic Boon
					</option><option value="racial">Racial</option>
				</select>
			</label>
		{:else if tab === 'backgrounds' || tab === 'skills'}
			<label style="display: flex; flex-direction: column; font-size: 12px; color: #5c432d">
				Ability
				<select
					value={param('ability')}
					onchange={(e) => set({ ability: sel_(e) })}
					style={selStyle}
				>
					<option value="">Any</option>{#each ABILITIES as a (a.key)}<option value={a.key}>
							{a.name}
						</option>{/each}
				</select>
			</label>
		{:else if tab === 'magic'}
			<label style="display: flex; flex-direction: column; font-size: 12px; color: #5c432d">
				Rarity
				<select value={param('rarity')} onchange={(e) => set({ rarity: sel_(e) })} style={selStyle}>
					<option value="">
						Any
					</option>{#each ['common', 'uncommon', 'rare', 'very rare', 'legendary'] as r (r)}<option
							value={r}
						>
							{cap(r)}
						</option>{/each}
				</select>
			</label>
		{:else if tab === 'actions'}
			<label style="display: flex; flex-direction: column; font-size: 12px; color: #5c432d">
				Takes
				<select value={param('time')} onchange={(e) => set({ time: sel_(e) })} style={selStyle}>
					<option value="">Any</option><option value="action">Action</option><option value="bonus">
						Bonus action
					</option><option value="reaction">Reaction</option><option value="free">
						Free
					</option><option value="special">Special</option>
				</select>
			</label>
		{:else if tab === 'conditions'}
			<label style="display: flex; flex-direction: column; font-size: 12px; color: #5c432d">
				Type
				<select value={param('type')} onchange={(e) => set({ type: sel_(e) })} style={selStyle}>
					<option value="">Any</option><option value="condition">Condition</option><option
						value="hazard"
					>
						Hazard
					</option><option value="status">Status</option>
				</select>
			</label>
		{/if}
		{#if filtersActive}
			<button
				type="button"
				onclick={() => set({}, true)}
				style="min-height: 40px; padding: 0 14px; border-radius: 8px; border: 1px solid #8a6a3c; background: transparent; color: #2b1a10"
			>
				Clear filters
			</button>
		{/if}
		<span aria-live="polite" style="margin-left: auto; color: #5c432d">
			{results.length} results
		</span>
	</div>

	<div style="display: flex; flex-wrap: wrap; align-items: flex-start; gap: 24px">
		<div
			style="flex: 1 1 260px; display: flex; flex-direction: column; gap: 6px; max-height: 75vh; overflow: auto"
		>
			{#each results as n (n.id)}
				{@const on = entry?.id === n.id}
				<button
					type="button"
					aria-pressed={on}
					onclick={() => set({ sel: n.id })}
					style="min-height: 44px; padding: 8px 14px; text-align: left; border-radius: 8px; border: 1px solid {on
						? '#7a1f17'
						: '#b59a63'}; background: {on
						? '#e8cd8f'
						: '#f6ebcd'}; color: #2b1a10; font-weight: 600; display: flex; align-items: center; gap: 10px"
				>
					<span style="color: #7a1f17; display: flex"><Svg d={n.icon} /></span>
					<span style="flex: 1; min-width: 0">{n.name}</span>
					<span style="font-size: 11px; color: #5c432d; font-weight: 500">{src(n.sourceId)}</span>
				</button>
			{/each}
			{#if results.length === 0}<div style="padding: 12px; color: #5c432d">No matches.</div>{/if}
		</div>

		<article
			aria-label="Details"
			style="flex: 999 1 520px; min-width: 0; box-sizing: border-box; padding: 32px; border-radius: 16px; background: #f6ebcd; border: 1px solid #b59a63"
		>
			{#if entry}
				<div style="display: flex; align-items: center; gap: 14px; color: #7a1f17">
					<Svg d={entry.icon} size={40} />
					<h1 style="margin: 0; font-family: 'Alegreya SC', Alegreya, serif; font-size: 36px">
						{entry.name}
					</h1>
				</div>
				<p style="margin: 12px 0 24px; max-width: 640px; font-size: 16px; line-height: 1.7">
					{entry.desc}
				</p>
				{#each entry.facts as [label, value] (label)}
					<div
						style="display: flex; flex-wrap: wrap; justify-content: space-between; gap: 8px; padding: 10px 0; border-top: 1px solid #b59a63"
					>
						<span style="color: #5c432d">{label}</span>
						<span style="font-weight: 600">{value}</span>
					</div>
				{/each}
				{#if entry.list?.length}
					<div style="padding: 10px 0; border-top: 1px solid #b59a63">
						<div style="color: #5c432d; margin-bottom: 6px">{entry.listTitle}</div>
						<ul style="margin: 0; padding-left: 20px">
							{#each entry.list as line, i (i)}<li>{line}</li>{/each}
						</ul>
					</div>
				{/if}
				{#if tab === 'classes'}
					<div style="margin-top: 16px"><ClassTable classId={entry.id} /></div>
				{/if}
				<p style="margin: 16px 0 0; font-size: 12px; color: #5c432d">
					{sourceName(entry.sourceId)} · Names, stats, and short summaries. Share this page's URL to link
					to this entry.
				</p>
			{:else}
				<h1 style="margin: 0; font-family: 'Alegreya SC', Alegreya, serif; font-size: 36px">
					Not found
				</h1>
				<p>Try another keyword.</p>
			{/if}
		</article>
	</div>
</main>
