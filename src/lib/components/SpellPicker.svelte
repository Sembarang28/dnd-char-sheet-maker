<script lang="ts">
	import { findClass } from '../data/content';
	import { SPELL_DB, rollChips, spellsOfClass, findSpell } from '../data/spellDb';
	import { spellLimits } from '../data/progression';
	import { choiceEffects } from '../rules/choices';
	import { abilityMod, finalAbilities, spellSlots } from '../rules/engine';
	import type { Character } from '../types';

	let { c = $bindable() }: { c: Character } = $props();

	let q = $state('');
	let tabLevel = $state(0);
	let allClasses = $state(false);
	let ignoreLimits = $state(false);

	const cls = $derived(findClass(c.classId));
	const maxLevel = $derived.by(() => {
		const s = spellSlots(c.classId, c.level);
		return s.pact ? s.pact.level : s.slots.length;
	});
	const levels = $derived(Array.from({ length: maxLevel + 1 }, (_, i) => i));
	const bonusCantrips = $derived(
		choiceEffects(c)
			.extraCantrips.filter((e) => e.list === c.classId)
			.reduce((n, e) => n + e.count, 0)
	);
	const baseLimits = $derived.by(() => {
		const l = spellLimits(
			c.classId,
			c.level,
			cls?.spellAbility ? abilityMod(finalAbilities(c)[cls.spellAbility]) : 0
		);
		// Magical Secrets picks (class choices) take the place of prepared spells
		return { ...l, prepared: Math.max(0, l.prepared - choiceEffects(c).preparedReserved) };
	});
	const limits = $derived({
		...baseLimits,
		cantrips: baseLimits.cantrips ? baseLimits.cantrips + bonusCantrips : bonusCantrips
	});
	const known = $derived(new Set(c.spells.map((s) => s.name.toLowerCase())));
	const nCantrips = $derived(c.spells.filter((s) => s.level === 0 && !s.from).length);
	const nPrepared = $derived(c.spells.filter((s) => s.level > 0 && s.prepared && !s.from).length);
	const grants = $derived(choiceEffects(c).grants);
	const countAt = (lv: number) => c.spells.filter((s) => s.level === lv).length;

	const pool = $derived(
		(allClasses || !cls ? SPELL_DB : spellsOfClass(cls.id)).filter((s) =>
			c.sourceIds.includes(s.sourceId)
		)
	);
	const list = $derived(
		pool
			.filter(
				(s) =>
					s.level === Math.min(tabLevel, maxLevel) &&
					(!q || s.name.toLowerCase().includes(q.toLowerCase()))
			)
			.sort((a, b) => a.name.localeCompare(b.name))
	);
	const full = (level: number) =>
		!ignoreLimits &&
		(level === 0
			? limits.cantrips > 0 && nCantrips >= limits.cantrips
			: limits.prepared > 0 && nPrepared >= limits.prepared);

	function add(name: string, level: number) {
		if (known.has(name.toLowerCase()) || full(level)) return;
		c.spells.push({ id: crypto.randomUUID(), name, level, prepared: true, notes: '' });
	}
	function remove(name: string) {
		if (c.spells.find((s) => s.name.toLowerCase() === name.toLowerCase())?.from) return; // managed in Class choices
		c.spells = c.spells.filter((s) => s.name.toLowerCase() !== name.toLowerCase());
	}
	let custom = $state('');
	let customLevel = $state(1);
</script>

{#if cls && cls.caster === 'none'}
	<p class="muted">{cls.name} has no base spellcasting. You can still add spells manually.</p>
{/if}

<div class="mb-2 flex flex-wrap items-center gap-3 text-sm" aria-live="polite">
	<span>Level {c.level} {cls?.name}:</span>
	{#if limits.cantrips}
		<b class={nCantrips > limits.cantrips ? 'err' : nCantrips === limits.cantrips ? 'ok' : ''}>
			Cantrips {nCantrips}/{limits.cantrips}
		</b>
	{/if}
	{#if limits.prepared}
		<b class={nPrepared > limits.prepared ? 'err' : nPrepared === limits.prepared ? 'ok' : ''}>
			Prepared spells {nPrepared}/{limits.prepared}
		</b>
	{/if}
	<span class="muted">Highest spell level: {maxLevel || '—'}</span>
</div>

<div class="mb-2 flex flex-wrap items-center gap-2" role="tablist" aria-label="Spell level">
	{#each levels as lv (lv)}
		<button
			class={['btn', Math.min(tabLevel, maxLevel) === lv && 'primary']}
			role="tab"
			aria-selected={Math.min(tabLevel, maxLevel) === lv}
			onclick={() => (tabLevel = lv)}
		>
			{lv === 0 ? 'Cantrips' : `Level ${lv}`}
			<span class="badge">{countAt(lv)}</span>
		</button>
	{/each}
</div>

<div class="mb-2 flex flex-wrap items-end gap-3">
	<label>Search <input type="search" bind:value={q} /></label>
	<label class="flex items-center gap-1">
		<input type="checkbox" bind:checked={allClasses} /> Show spells from all classes
	</label>
	<label class="flex items-center gap-1">
		<input type="checkbox" bind:checked={ignoreLimits} /> Ignore class limits
	</label>
</div>

<div class="grid items-start gap-3 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
	<ul class="card max-h-[28rem] overflow-auto" aria-label="Spell catalog">
		{#each list as s (s.id)}
			{@const have = known.has(s.name.toLowerCase())}
			<li class="border-b py-2" style="border-color: var(--border)">
				<div class="flex items-start justify-between gap-2">
					<div class="min-w-0">
						<b>{s.name}</b>
						<span class="badge">{s.school}</span>
						{#if s.concentration}<span class="badge">Concentration</span>{/if}
						{#if s.ritual}<span class="badge">Ritual</span>{/if}
						<p class="muted text-xs">
							{s.time} · {s.range} · {s.duration} · {s.components}{s.material
								? ` (${s.material})`
								: ''}
						</p>
						<p class="mt-1 text-sm">{s.desc}</p>
						{#if rollChips(s).length}
							<p class="mt-1 flex flex-wrap gap-1">
								{#each rollChips(s) as chip (chip)}<span class="badge roll">🎲 {chip}</span>{/each}
								{#if s.upcast}<span class="badge">scales with slot</span>{/if}
							</p>
						{/if}
					</div>
					{#if have}
						<button class="btn" onclick={() => remove(s.name)}>✔ Selected</button>
					{:else}
						<button class="btn" disabled={full(s.level)} onclick={() => add(s.name, s.level)}>
							{full(s.level) ? 'Limit reached' : '+ Add'}
						</button>
					{/if}
				</div>
			</li>
		{:else}
			<li class="muted">
				No spells at this level for {allClasses ? 'any class' : (cls?.name ?? 'this class')}.
			</li>
		{/each}
	</ul>

	<div class="card max-h-[28rem] overflow-auto">
		<h3 class="mb-1 font-semibold">Your spells ({c.spells.length})</h3>
		{#each levels as lv (lv)}
			{@const mine = c.spells.filter((s) => s.level === lv)}
			{#if mine.length}
				<p class="muted mt-2 text-xs uppercase">{lv === 0 ? 'Cantrips' : `Level ${lv}`}</p>
				{#each mine as s (s.id)}
					{@const row = findSpell(s.name)}
					<div class="flex items-center justify-between py-0.5">
						<label class="flex min-w-0 items-center gap-2">
							{#if lv > 0}<input
									type="checkbox"
									bind:checked={s.prepared}
									aria-label="Prepared {s.name}"
								/>{/if}
							<span>
								{s.name}{#if row && rollChips(row).length}<small class="muted">
										· {rollChips(row)[0]}
									</small>{/if}
							</span>
						</label>
						<button class="btn danger" aria-label="Remove {s.name}" onclick={() => remove(s.name)}>
							✕
						</button>
					</div>
				{/each}
			{/if}
		{:else}
			<p class="muted">No spells yet.</p>
		{/each}
		{#if grants.length}
			<p class="muted mt-3 text-xs uppercase">
				Granted (always prepared, don't count toward your limit)
			</p>
			{#each grants as g, gi (`${g.name}-${gi}`)}
				<div class="py-0.5">
					{g.name}
					<span class="badge">{g.level === 0 ? 'cantrip' : `lv ${g.level}`}</span>
					<small class="muted">{g.source}{g.ability ? ` · ${g.ability.toUpperCase()}` : ''}</small>
				</div>
			{/each}
		{/if}
		{#each c.spells.filter((s) => s.level > maxLevel) as s (s.id)}
			<div class="flex items-center justify-between py-0.5">
				<span class="warn">{s.name} (level {s.level}: above your slots)</span>
				<button class="btn danger" aria-label="Remove {s.name}" onclick={() => remove(s.name)}>
					✕
				</button>
			</div>
		{/each}
		<div
			class="mt-3 flex flex-wrap items-end gap-2 border-t pt-2"
			style="border-color: var(--border)"
		>
			<label>Custom spell <input bind:value={custom} /></label>
			<label>
				Lv <input class="w-14" type="number" min="0" max="9" bind:value={customLevel} />
			</label>
			<button
				class="btn"
				disabled={!custom.trim()}
				onclick={() => {
					c.spells.push({
						id: crypto.randomUUID(),
						name: custom.trim(),
						level: customLevel,
						prepared: true,
						notes: ''
					});
					custom = '';
				}}
			>
				Add
			</button>
		</div>
	</div>
</div>
<p class="muted mt-2 text-xs">
	Descriptions are short summaries; spell lists and rolls come from the 2024 PHB data. Checking
	"Prepared" counts toward your limit.
</p>

<style>
	.roll {
		color: var(--gold);
		border-color: color-mix(in srgb, var(--gold) 45%, var(--border));
	}
</style>
