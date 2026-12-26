<script lang="ts">
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { onMount } from 'svelte';
	import { store } from '../../../lib/store.svelte';
	import {
		xpForLevel,
		ABILITIES,
		SKILLS,
		ALIGNMENTS,
		ARMORS,
		BACKGROUNDS,
		CLASSES,
		SOURCES,
		SPECIES,
		SUBCLASSES,
		bySource,
		findBackground,
		findClass
	} from '../../../lib/data/content';
	import { computeDerived, fmt, validateCharacter } from '../../../lib/rules/engine';
	import { autofill, randomCharacter } from '../../../lib/data/autofill';
	import { migrate, clearDraft, loadDraft, saveDraft } from '../../../lib/storage';
	import AbilityBuilder from '../../../lib/components/AbilityBuilder.svelte';
	import AsiPicker from '../../../lib/components/AsiPicker.svelte';
	import ItemPicker from '../../../lib/components/ItemPicker.svelte';
	import { applyStartingGold, applyStartingKit, kitItems } from '../../../lib/data/equipment';
	import { STARTING_GOLD } from '../../../lib/data/items';
	import SpellPicker from '../../../lib/components/SpellPicker.svelte';
	import SkillPicker from '../../../lib/components/SkillPicker.svelte';
	import OriginExtras from '../../../lib/components/OriginExtras.svelte';
	import ClassInfo from '../../../lib/components/ClassInfo.svelte';
	import type { FeatureRef } from '../../../lib/types';
	import Svg from '../../../lib/components/Svg.svelte';
	import { CLASS_PATH, UI_PATH } from '../../../lib/data/uiIcons';
	import { pendingChoices, selectedOption } from '../../../lib/rules/choices';
	import ClassChoices from '../../../lib/components/ClassChoices.svelte';
	import ClassTable from '../../../lib/components/ClassTable.svelte';
	import Icon from '../../../lib/components/Icon.svelte';
	import InfoPanel from '../../../lib/components/InfoPanel.svelte';
	import { BACKGROUND_DESC } from '../../../lib/data/descriptions';
	import SourceBadge from '../../../lib/components/SourceBadge.svelte';
	import type { Character } from '../../../lib/types';

	const steps = [
		'Identity & sources',
		'Class',
		'Species',
		'Background',
		'Ability scores',
		'Skills',
		'Spells',
		'Equipment',
		'Personality',
		'Review'
	];
	const heads = [
		'Who is your character?',
		'Choose a class',
		'Choose a species',
		'Choose a background',
		'Set ability scores',
		'Choose skills',
		'Choose spells',
		'Choose equipment',
		'Personality',
		'Review your character'
	];
	const subs = [
		'Name, level, alignment, and the books you are using.',
		'Your class sets how you fight, your hit die, and saving throws.',
		'Species sets your size, speed, and natural traits.',
		'Your background gives skills, an origin feat, and an ability bonus.',
		'Standard array, point buy, random, or manual. Highlighted cards are your class’s primary abilities.',
		'Pick the skills your class lets you learn, plus expertise if you have it.',
		'Cantrips and prepared spells, limited by your class and level.',
		'Take the class starting kit or buy items with starting gold.',
		'Traits, ideals, bonds, and flaws. All optional.',
		'Check every choice before saving.'
	];
	const stepIcons = [
		UI_PATH.pen,
		CLASS_PATH.Fighter,
		UI_PATH.people,
		UI_PATH.scroll,
		UI_PATH.dice,
		UI_PATH.star,
		UI_PATH.spark,
		CLASS_PATH.Paladin,
		UI_PATH.heart,
		UI_PATH.check
	];
	let step = $state(0);
	type PV = { type: 'species' | 'background' | 'class' | 'subclass'; id: string } | null;
	let hover = $state<PV>(null);
	let featHover = $state<{ name: string; level: number } | null>(null);
	let featPin = $state<FeatureRef>(null);
	let c = $state<Character>(store.blank());
	let loaded = $state(false);
	let saved = $state('');
	let tried = $state(false);

	onMount(() => {
		store.init();
		const draft = loadDraft();
		if (draft) c = migrate(draft);
		loaded = true;
	});

	$effect(() => {
		const snap = $state.snapshot(c);
		if (!loaded) return;
		saveDraft(snap);
		saved = `Draft saved ${new Date().toLocaleTimeString()}`;
	});

	const active = $derived(c.sourceIds);
	const issues = $derived(validateCharacter(c));
	const errors = $derived(issues.filter((i) => i.level === 'error'));
	const stepFields: string[][] = [
		['name', 'sources'],
		['class', 'level', 'subclass', 'choices'],
		['species', 'speciesChoices'],
		['background'],
		['abilities', 'bgBonus', 'asi'],
		['skills', 'expertise'],
		[],
		[],
		[],
		[]
	];
	const stepIssues = $derived(issues.filter((i) => stepFields[step].includes(i.field)));
	const stepBlocked = $derived(stepIssues.some((i) => i.level === 'error'));
	const allSubs = $derived(
		SUBCLASSES.filter((s) => s.classId === c.classId && active.includes(s.sourceId))
	);
	const d = $derived(computeDerived(c));

	const identity = $derived(
		`Level ${c.level} ${SPECIES.find((x) => x.id === c.speciesId)?.name ?? '—'} ${findClass(c.classId)?.name ?? '—'}`
	);
	const vitals = $derived([
		{ icon: UI_PATH.heart, label: 'HP', value: d.hpMax },
		{ icon: CLASS_PATH.Paladin, label: 'AC', value: d.ac },
		{ icon: UI_PATH.bolt, label: 'Initiative', value: fmt(d.initiative) },
		{ icon: UI_PATH.boot, label: 'Speed', value: d.speed }
	]);
	const sheetAbilities = $derived(
		ABILITIES.map(({ key }) => ({
			key: key.toUpperCase(),
			mod: c.baseAbilities[key] ? fmt(d.mods[key]) : '—',
			total: c.baseAbilities[key] ? d.abilities[key] : '—',
			save: !!findClass(c.classId)?.saves.includes(key)
		}))
	);
	const speciesChoiceSummary = $derived(
		pendingChoices(c)
			.filter(
				(x) =>
					x.speciesId &&
					x.kind === 'option' &&
					!x.id.endsWith('.ability') &&
					!x.id.endsWith('.size')
			)
			.map((x) => selectedOption(c, x)?.label)
			.filter(Boolean)
			.join(', ')
	);
	const traits = $derived([
		{ label: 'Saving throws', value: findClass(c.classId)?.saves.join(', ').toUpperCase() ?? '—' },
		{
			label: 'Background skills',
			value:
				(findBackground(c.backgroundId)?.skills ?? [])
					.map((x) => SKILLS.find((k) => k.id === x)?.name ?? x)
					.join(', ') || '—'
		},
		{ label: 'Origin feat', value: findBackground(c.backgroundId)?.feat ?? '—' },
		{ label: 'Species choices', value: speciesChoiceSummary || '—' },
		{ label: 'Resistances', value: d.resistances.join(', ') || '—' },
		{ label: 'Proficiency', value: fmt(d.prof) },
		{ label: 'Alignment', value: c.alignment }
	]);
	function stepValue(n: number): string {
		switch (n) {
			case 0:
				return c.name || 'Not named yet';
			case 1:
				return SPECIES.find((x) => x.id === c.speciesId)?.name ?? 'Choose';
			case 2:
				return findBackground(c.backgroundId)?.name ?? 'Choose';
			case 3:
				return findClass(c.classId) ? `${findClass(c.classId)!.name} ${c.level}` : 'Choose';
			case 4:
				return issues.some((i) => i.field === 'abilities' || i.field === 'bgBonus')
					? 'Needs scores'
					: 'Complete';
			case 5:
				return `${c.classSkills.length} chosen`;
			case 6:
				return `${c.spells.length} spells`;
			case 7:
				return c.startingMode === 'kit'
					? 'Class kit'
					: c.startingMode === 'gold'
						? 'Starting gold'
						: 'Not set';
			case 8:
				return c.personality || c.ideals ? 'Filled in' : 'Optional';
			default:
				return 'Review & save';
		}
	}

	/** Level belongs to the Class step (book: "Choose a Class → Write Your Level"). */
	function setLevel(v: number) {
		const prev = c.level;
		const next = Math.min(20, Math.max(1, Math.round(v) || 1));
		if (!c.xp || c.xp === String(xpForLevel(prev))) c.xp = String(xpForLevel(next));
		c.level = next;
	}
	function toggleSource(id: string, on: boolean) {
		c.sourceIds = on ? [...c.sourceIds, id] : c.sourceIds.filter((s) => s !== id);
		if (c.sourceIds.length === 0) c.sourceIds = ['phb2024'];
	}
	function next() {
		tried = true;
		if (!stepBlocked) {
			step++;
			tried = false;
		}
	}
	function pickSpecies(id: string) {
		const prev = c.speciesId;
		c.speciesId = id;
		if (prev && prev !== id)
			c.choices = Object.fromEntries(
				Object.entries(c.choices ?? {}).filter(([k]) => !k.startsWith(prev + '.'))
			);
	}
	function pickClass(id: string) {
		c.classId = id;
		c.subclassId = '';
		c.classSkills = [];
		c.choices = {};
		c.spells = c.spells.filter((sp) => !sp.from);
	}
	function pickBackground(id: string) {
		c.backgroundId = id;
		c.classSkills = c.classSkills.filter(
			(s) => !((findBackground(id)?.skills ?? []) as string[]).includes(s)
		);
		const bg = findBackground(id);
		if (bg) c.bgBonus = { [bg.abilities[0]]: 2, [bg.abilities[1]]: 1 };
	}
	function finish() {
		if (errors.length) return;
		const done = autofill($state.snapshot(c), { overwrite: false });
		store.save(done);
		clearDraft();
		void goto(resolve('/characters/[id]', { id: done.id }));
	}
	// Right panel: the hovered/focused item, otherwise the current selection.
	const selectedPreview = $derived<PV>(
		step === 2 && c.speciesId
			? { type: 'species', id: c.speciesId }
			: step === 3 && c.backgroundId
				? { type: 'background', id: c.backgroundId }
				: step === 1 && c.subclassId
					? { type: 'subclass', id: c.subclassId }
					: step === 1 && c.classId
						? { type: 'class', id: c.classId }
						: null
	);
	const preview = $derived(hover ?? selectedPreview);
	const infoClassId = $derived(hover?.type === 'class' ? hover.id : c.classId);
	const infoSubId = $derived(hover?.type === 'subclass' ? hover.id : c.subclassId);
	const infoFeature = $derived<FeatureRef>(
		featHover ? { classId: c.classId, name: featHover.name, level: featHover.level } : featPin
	);
	const hv = (type: NonNullable<PV>['type'], id: string) => ({
		onmouseenter: () => (hover = { type, id }),
		onmouseleave: () => (hover = null),
		onfocusin: () => (hover = { type, id }),
		onfocusout: () => (hover = null)
	});

	function auto() {
		c = autofill($state.snapshot(c), { overwrite: true });
		tried = false;
	}
	function surprise() {
		c = randomCharacter($state.snapshot(c));
		step = steps.length - 1;
	}
	function reset() {
		clearDraft();
		c = store.blank();
		step = 0;
	}
</script>

<nav
	aria-label="Steps"
	style="display: flex; flex-wrap: wrap; gap: 8px; padding: 16px 32px; border-bottom: 1px solid #b59a63"
>
	{#each steps as label, n (label)}
		{@const on = n === step}
		<button
			type="button"
			onclick={() => (step = n)}
			aria-current={on ? 'step' : undefined}
			disabled={n > step && stepBlocked}
			style="flex: 1 1 160px; display: flex; align-items: center; gap: 12px; min-height: 56px; padding: 8px 14px; text-align: left; border-radius: 10px; border: 1px solid {on
				? '#7a1f17'
				: '#b59a63'}; background: {on ? '#e8cd8f' : 'transparent'}; color: #2b1a10; opacity: {n >
				step && stepBlocked
				? 0.55
				: 1}"
		>
			<span
				style="flex: none; width: 28px; height: 28px; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-weight: 700; background: {n <=
				step
					? '#7a1f17'
					: '#b59a63'}; color: {n <= step ? '#fbf0d4' : '#2b1a10'}"
			>
				<Svg d={stepIcons[n]} size={17} />
			</span>
			<span style="display: flex; flex-direction: column; min-width: 0">
				<span style="font-weight: 600">{label}</span>
				<span
					style="font-size: 12px; color: #5c432d; overflow: hidden; text-overflow: ellipsis; white-space: nowrap"
				>
					{stepValue(n)}
				</span>
			</span>
		</button>
	{/each}
</nav>

<div
	style="display: flex; flex-wrap: wrap; align-items: flex-start; gap: 32px; padding: 32px; max-width: 1440px; margin: 0 auto; box-sizing: border-box"
>
	<main style="flex: 999 1 560px; min-width: 0; display: flex; flex-direction: column; gap: 24px">
		<div>
			<h1
				style="margin: 0; font-family: 'Alegreya SC', Alegreya, serif; font-size: 36px; line-height: 1.2"
			>
				{heads[step]}
			</h1>
			<p style="margin: 8px 0 0; color: #5c432d; max-width: 620px">{subs[step]}</p>
		</div>

		<div style="display: flex; flex-wrap: wrap; align-items: center; gap: 8px">
			<button class="btn primary" onclick={surprise}>🎲 Create a full random character</button>
			<button
				class="btn"
				onclick={auto}
				disabled={!c.classId}
				title="Fill abilities, skills, armor, attacks, equipment, spells, features, and proficiencies from your choices"
			>
				⚡ Auto-fill from my choices
			</button>
			<span class="muted" aria-live="polite" style="font-size: 13px">
				{saved} · <button type="button" class="underline" onclick={reset}>Start over</button>
			</span>
		</div>

		{#if tried || stepIssues.length}
			<div
				role="alert"
				style="padding: 12px 16px; border-radius: 10px; border: 1px solid #b59a63; background: #f6ebcd"
			>
				{#each stepIssues as i, idx (idx)}
					<p class={i.level === 'error' ? 'err' : 'warn'}>
						{i.level === 'error' ? '✖' : '⚠'}
						{i.message}
					</p>
				{/each}
			</div>
		{/if}

		<section class="min-w-0" aria-labelledby="step-title">
			<h2 id="step-title" class="sr-only">{steps[step]}</h2>

			{#if step === 0}
				<div class="grid gap-3 sm:grid-cols-2">
					<label class="block">
						Character name
						<input class="w-full" bind:value={c.name} aria-invalid={!c.name.trim()} />
					</label>
					<label class="block">
						Player name <input class="w-full" bind:value={c.playerName} />
					</label>
					<label class="block">
						Alignment
						<select class="w-full" bind:value={c.alignment}>
							{#each ALIGNMENTS as a (a)}<option>{a}</option>{/each}
						</select>
					</label>
				</div>
				<fieldset class="mt-4">
					<legend class="font-semibold">Active content sources</legend>
					{#each SOURCES as s (s.id)}
						<label class="flex items-center gap-2">
							<input
								type="checkbox"
								checked={c.sourceIds.includes(s.id)}
								onchange={(e) => toggleSource(s.id, e.currentTarget.checked)}
							/>
							{s.name} <span class="badge">ruleset {s.ruleset}</span>
						</label>
					{/each}
					<p class="muted mt-1 text-sm">
						Content is names and mechanical metadata only; see the About page.
					</p>
				</fieldset>
			{:else if step === 1}
				<div
					style="display: flex; flex-wrap: wrap; align-items: center; gap: 12px 20px; padding: 14px 16px; margin-bottom: 16px; border-radius: 12px; background: #f6ebcd; border: 1px solid #b59a63"
				>
					<label style="display: flex; align-items: center; gap: 10px; font-weight: 600">
						Level
						<input
							type="number"
							min="1"
							max="20"
							value={c.level}
							oninput={(e) => {
								if (+e.currentTarget.value > 20) e.currentTarget.value = '20';
							}}
							onchange={(e) => {
								setLevel(+e.currentTarget.value);
								// show the clamped level even when the stored value did not change
								e.currentTarget.value = String(c.level);
							}}
							style="width: 88px"
						/>
					</label>
					<span class="muted" style="font-size: 13px">
						XP {c.xp || xpForLevel(c.level)} · Proficiency {fmt(d.prof)} · most characters start at level
						1; from level 3 you choose a subclass.
					</span>
				</div>
				<div class="grid gap-2 sm:grid-cols-3">
					{#each bySource(CLASSES, active) as k (k.id)}
						<label class="card cursor-pointer" {...hv('class', k.id)}>
							<input
								type="radio"
								name="class"
								checked={c.classId === k.id}
								onchange={() => pickClass(k.id)}
							/>
							<Icon type="class" id={k.id} /><b>{k.name}</b>
							<SourceBadge id={k.sourceId} />
							<span class="muted block text-xs">
								d{k.hitDie} · Save {k.saves.join('/').toUpperCase()}{k.caster !== 'none'
									? ' · Caster'
									: ''}
							</span>
						</label>
					{/each}
				</div>
				{#if c.classId}
					<fieldset class="mt-5">
						<legend class="font-semibold">
							Subclass {findClass(c.classId)?.name}
							<span class="muted text-sm">(optional; features apply by level)</span>
						</legend>
						<div class="mt-2 grid gap-2 sm:grid-cols-2">
							<label class="card cursor-pointer">
								<input
									type="radio"
									name="subclass"
									checked={!c.subclassId}
									onchange={() => (c.subclassId = '')}
								/>
								<b>None yet</b>
							</label>
							{#each allSubs as s (s.id)}
								<label class="card cursor-pointer" {...hv('subclass', s.id)}>
									<input
										type="radio"
										name="subclass"
										checked={c.subclassId === s.id}
										onchange={() => (c.subclassId = s.id)}
									/>
									<Icon type="subclass" id={s.id} /><b>{s.name}</b>
									<SourceBadge id={s.sourceId} />
									<span class="badge">from lv {s.level}</span>
									{#if c.level < s.level}<span class="muted block text-xs">
											Not active at level {c.level}
										</span>{/if}
								</label>
							{/each}
						</div>
					</fieldset>
				{/if}
				{#if c.classId}
					<ClassChoices bind:c kinds="option" />
					<div class="mt-5">
						<ClassTable
							classId={c.classId}
							level={c.level}
							subclassId={c.subclassId}
							onhover={(f: { name: string; level: number } | null) => (featHover = f)}
							onpick={(f: { name: string; level: number }) =>
								(featPin = { classId: c.classId, name: f.name, level: f.level })}
						/>
					</div>
				{/if}
			{:else if step === 2}
				<div class="grid gap-2 sm:grid-cols-3">
					{#each bySource(SPECIES, active) as s (s.id)}
						<label
							class="card flex cursor-pointer items-center justify-between"
							class:ring-2={c.speciesId === s.id}
							{...hv('species', s.id)}
						>
							<span>
								<input
									type="radio"
									name="species"
									checked={c.speciesId === s.id}
									onchange={() => pickSpecies(s.id)}
								/>
								{s.name}
								<span class="muted text-xs">· {s.size}, {s.speed} ft</span>
							</span>
							<SourceBadge id={s.sourceId} />
						</label>
					{/each}
				</div>
				{#if c.speciesId}<ClassChoices bind:c scope="species" kinds="all" />{/if}
				{#if c.speciesId === 'human'}<OriginExtras bind:c mode="human" />{/if}
			{:else if step === 3}
				<div class="grid gap-2 sm:grid-cols-2">
					{#each bySource(BACKGROUNDS, active) as b (b.id)}
						<label
							class="card cursor-pointer"
							title={BACKGROUND_DESC[b.id]}
							{...hv('background', b.id)}
						>
							<input
								type="radio"
								name="bg"
								checked={c.backgroundId === b.id}
								onchange={() => pickBackground(b.id)}
							/>
							<Icon type="background" id={b.id} /><b>{b.name}</b>
							<SourceBadge id={b.sourceId} />
							<span class="muted block text-xs">
								Ability: {b.abilities.join('/').toUpperCase()} · Skill: {b.skills.join(', ')} · Feat:
								{b.feat}
							</span>
						</label>
					{/each}
				</div>
				<OriginExtras bind:c />
			{:else if step === 4}
				<AbilityBuilder bind:c />
				<AsiPicker bind:c />
			{:else if step === 5}
				<SkillPicker bind:c />
				<ClassChoices bind:c kinds="expertise" />
			{:else if step === 6}
				<SpellPicker bind:c />
			{:else if step === 7}
				<fieldset class="mb-4">
					<legend class="font-semibold">Starting equipment</legend>
					<div class="mt-2 grid gap-3 md:grid-cols-2">
						<label class="card cursor-pointer">
							<input
								type="radio"
								name="startmode"
								checked={c.startingMode === 'kit'}
								disabled={!c.classId}
								onchange={() => applyStartingKit(c)}
							/>
							<b>Option A — class starting kit</b>
							<span class="muted block text-xs">
								{#each kitItems(c.classId) as k, i (i)}{k.qty > 1 ? `${k.qty}× ` : ''}{k.name}{i <
									kitItems(c.classId).length - 1
										? ', '
										: ''}{:else}Choose a class first.{/each}
							</span>
						</label>
						<label class="card cursor-pointer">
							<input
								type="radio"
								name="startmode"
								checked={c.startingMode === 'gold'}
								disabled={!c.classId}
								onchange={() => applyStartingGold(c)}
							/>
							<b>Option B — starting gold</b>
							<span class="muted block text-xs">
								{STARTING_GOLD[c.classId] ?? '—'} gp to spend on any items from the catalog.
							</span>
						</label>
					</div>
				</fieldset>
				<ItemPicker bind:c />
			{:else if step === 8}
				<div class="grid gap-3 sm:grid-cols-2">
					<label class="block">
						Personality traits <textarea class="w-full" rows="3" bind:value={c.personality}
						></textarea>
					</label>
					<label class="block">
						Ideals <textarea class="w-full" rows="3" bind:value={c.ideals}></textarea>
					</label>
					<label class="block">
						Bonds <textarea class="w-full" rows="3" bind:value={c.bonds}></textarea>
					</label>
					<label class="block">
						Flaws <textarea class="w-full" rows="3" bind:value={c.flaws}></textarea>
					</label>
				</div>
				<div class="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
					{#each [['age', 'Age'], ['height', 'Height'], ['weight', 'Weight'], ['eyes', 'Eyes'], ['skin', 'Skin'], ['hair', 'Hair']] as const as [k, label] (k)}
						<label class="block">{label} <input class="w-full" bind:value={c[k]} /></label>
					{/each}
				</div>
				<div class="mt-4 grid gap-3 sm:grid-cols-2">
					<label class="block">
						Character appearance
						<textarea class="w-full" rows="5" bind:value={c.appearance}></textarea>
					</label>
					<label class="block">
						Character backstory
						<textarea class="w-full" rows="5" bind:value={c.backstory}></textarea>
					</label>
				</div>
				<fieldset class="mt-4 grid gap-2 sm:grid-cols-3">
					<legend class="font-semibold">Armor</legend>
					<label>
						Armor
						<select class="w-full" bind:value={c.armorId}>
							{#each ARMORS as a (a.id)}<option value={a.id}>{a.name}</option>{/each}
						</select>
					</label>
					<label class="flex items-end gap-2">
						<input type="checkbox" bind:checked={c.shield} /> Shield (+2 AC)
					</label>
				</fieldset>
			{:else}
				<div class="grid gap-3 sm:grid-cols-2">
					<div>
						<p class="text-xl font-bold">{c.name || '(unnamed)'}</p>
						<p>
							Level {c.level}
							{SPECIES.find((s) => s.id === c.speciesId)?.name}
							{findClass(c.classId)?.name} · {findBackground(c.backgroundId)?.name}
						</p>
					</div>
					<dl class="grid grid-cols-4 gap-2">
						<div class="stat">
							<dt class="muted text-xs">HP</dt>
							<dd><b>{d.hpMax}</b></dd>
						</div>
						<div class="stat">
							<dt class="muted text-xs">AC</dt>
							<dd><b>{d.ac}</b></dd>
						</div>
						<div class="stat">
							<dt class="muted text-xs">Init</dt>
							<dd><b>{fmt(d.initiative)}</b></dd>
						</div>
						<div class="stat">
							<dt class="muted text-xs">Prof</dt>
							<dd><b>{fmt(d.prof)}</b></dd>
						</div>
					</dl>
				</div>
				<div class="mt-3">
					{#each issues as i, idx (idx)}
						<p class={i.level === 'error' ? 'err' : 'warn'}>
							{i.level === 'error' ? '✖' : '⚠'}
							{i.message}
						</p>
					{:else}
						<p class="ok">
							✔ No issues. Equipment, spells, and play HP can be managed on the character sheet.
						</p>
					{/each}
				</div>
			{/if}
		</section>

		<div
			style="display: flex; justify-content: space-between; gap: 12px; padding-top: 16px; border-top: 1px solid #b59a63"
		>
			<button type="button" class="btn" disabled={step === 0} onclick={() => step--}>Back</button>
			{#if step < steps.length - 1}
				<button type="button" class="btn primary" onclick={next}>Next: {steps[step + 1]}</button>
			{:else}
				<button type="button" class="btn primary" disabled={errors.length > 0} onclick={finish}>
					Save character
				</button>
			{/if}
		</div>
	</main>

	<div
		style="flex: 1 1 320px; max-width: 100%; position: sticky; top: 16px; align-self: flex-start; max-height: calc(100vh - 32px); overflow-y: auto; display: flex; flex-direction: column; gap: 16px"
	>
		{#if step >= 1 && step <= 3}
			<p
				class="muted"
				style="position: sticky; top: 0; z-index: 1; margin: 0; padding: 8px 12px; border-radius: 10px; border: 1px solid #b59a63; background: #ead9ae; font-size: 12px"
			>
				Original summary; full rules are in the source books.
			</p>
		{/if}
		{#if step === 1}
			<ClassInfo classId={infoClassId} subclassId={infoSubId} feature={infoFeature} />
		{:else if step >= 1 && step <= 3}
			<InfoPanel {preview} />
		{/if}

		<aside
			aria-label="Character sheet"
			style="box-sizing: border-box; display: flex; flex-direction: column; gap: 16px; padding: 24px; border-radius: 16px; background: #f6ebcd; border: 1px solid #b59a63"
		>
			<div>
				<div
					style="font-family: 'Alegreya SC', Alegreya, serif; font-size: 26px; font-weight: 800; line-height: 1.2"
				>
					{c.name || 'Unnamed'}
				</div>
				<div style="color: #5c432d">{identity}</div>
			</div>
			<div style="display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 8px">
				{#each vitals as v (v.label)}
					<div
						style="display: flex; flex-direction: column; align-items: center; padding: 10px 4px; border-radius: 10px; background: #ead9ae"
					>
						<span style="color: #7a1f17; display: flex"><Svg d={v.icon} /></span>
						<span
							style="font-family: 'Alegreya SC', Alegreya, serif; font-size: 24px; font-weight: 700; color: #7a1f17"
						>
							{v.value}
						</span>
						<span style="font-size: 12px; color: #5c432d">{v.label}</span>
					</div>
				{/each}
			</div>
			<div style="display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px">
				{#each sheetAbilities as a (a.key)}
					<div
						style="display: flex; flex-direction: column; align-items: center; padding: 8px; border-radius: 10px; border: 1px solid {a.save
							? '#7a1f17'
							: '#b59a63'}"
					>
						<span style="font-size: 12px; color: #5c432d">{a.key}</span>
						<span style="font-size: 20px; font-weight: 700">{a.mod}</span>
						<span style="font-size: 12px; color: #5c432d">{a.total}</span>
					</div>
				{/each}
			</div>
			<div style="display: flex; flex-direction: column; gap: 8px">
				{#each traits as t (t.label)}
					<div
						style="display: flex; justify-content: space-between; gap: 16px; padding-bottom: 8px; border-bottom: 1px solid #b59a63"
					>
						<span style="color: #5c432d">{t.label}</span>
						<span style="text-align: right; font-weight: 500">{t.value}</span>
					</div>
				{/each}
			</div>
		</aside>
	</div>
</div>
