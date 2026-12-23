<script lang="ts">
	import { SKILLS } from '../data/content';
	import { rollChips } from '../data/spellDb';
	import { baseSkillProficiencies, skillProficiencies } from '../rules/engine';
	import {
		CHOICES,
		casterMaxLevel,
		choiceEffects,
		expertiseOptions,
		optionAvailable,
		pendingChoices,
		pickOf,
		picked,
		pruneMulti,
		requiresText,
		selectedOption,
		skillOptions,
		spellPool,
		type ChoiceDef
	} from '../rules/choices';
	import type { Character } from '../types';

	let {
		c = $bindable(),
		kinds = 'all',
		scope = 'class'
	}: {
		c: Character;
		kinds?: 'option' | 'expertise' | 'all';
		scope?: 'class' | 'species' | 'all';
	} = $props();

	// 'option' (class step) = every choice that is made while building the class (option, multi, spells);
	// 'expertise' (skills step) = expertise and skill picks.
	const defs = $derived(
		pendingChoices(c).filter(
			(d) =>
				(kinds === 'all' ||
					d.kind === kinds ||
					(kinds === 'option' &&
						(d.kind === 'multi' ||
							d.kind === 'spells' ||
							(d.kind === 'skill' && scope === 'species'))) ||
					(kinds === 'expertise' && d.kind === 'skill' && scope !== 'species')) &&
				(scope === 'all' || (scope === 'species') === !!d.speciesId)
		)
	);
	const known = $derived(baseSkillProficiencies(c));
	const proficient = $derived(skillProficiencies(c));
	const skillName = (id: string) => SKILLS.find((s) => s.id === id)?.name ?? id;

	function prune() {
		const picks = choiceEffects(c).spellPicks;
		c.spells = c.spells.filter((sp) => !sp.from || picks.some((p) => p.choiceId === sp.from));
	}
	/** Remove picks of choices whose `when` option is no longer selected (Lessons of the First Ones). */
	function dropDependents() {
		const live = new Set(pendingChoices(c).map((d) => d.id));
		const next = { ...c.choices };
		for (const d of CHOICES) if (d.when && !live.has(d.id)) delete next[d.id];
		c.choices = next;
	}
	function setOption(d: ChoiceDef, id: string) {
		c.choices = { ...c.choices, [d.id]: [id] };
		prune();
	}
	function toggleMulti(d: ChoiceDef, id: string) {
		const cur = picked(c, d.id);
		const max = pickOf(d, c.level);
		// full quota: the new pick replaces the oldest one instead of being refused
		const base = !cur.includes(id) && cur.length >= max ? cur.slice(cur.length - max + 1) : cur;
		const next = pruneMulti(c, d, base.includes(id) ? base.filter((x) => x !== id) : [...base, id]);
		c.choices = { ...c.choices, [d.id]: next };
		dropDependents();
		prune();
	}
	function toggleExpertise(d: ChoiceDef, skill: string, max: number) {
		const cur = picked(c, d.id);
		const next = cur.includes(skill)
			? cur.filter((x) => x !== skill)
			: [...cur.slice(Math.max(0, cur.length - max + 1)), skill];
		c.choices = { ...c.choices, [d.id]: next };
	}
	function toggleCantrip(choiceId: string, name: string, level: number, max: number) {
		const mine = c.spells.filter((s) => s.from === choiceId);
		if (mine.some((s) => s.name === name))
			c.spells = c.spells.filter((s) => !(s.from === choiceId && s.name === name));
		else if (!c.spells.some((s) => s.name === name)) {
			if (mine.length >= max) {
				const drop = mine[0];
				c.spells = c.spells.filter((s) => s.id !== drop.id);
			}
			c.spells.push({
				id: crypto.randomUUID(),
				name,
				level,
				prepared: true,
				notes: '',
				from: choiceId
			});
		}
	}
	function toggleBook(d: ChoiceDef, name: string, max: number) {
		const cur = picked(c, d.id);
		const base = !cur.includes(name) && cur.length >= max ? cur.slice(cur.length - max + 1) : cur;
		c.choices = {
			...c.choices,
			[d.id]: base.includes(name) ? base.filter((x) => x !== name) : [...base, name]
		};
	}
	const picks = $derived(choiceEffects(c).spellPicks);
	/** Spells already granted by species, background or subclass: picking them again adds nothing. */
	const grantedBy = $derived(
		new Map(choiceEffects(c).grants.map((g) => [g.name.toLowerCase(), g.source]))
	);
	const owns = (d: ChoiceDef, choiceId: string) =>
		d.kind === 'multi' ? choiceId.startsWith(d.id + ':') : choiceId === d.id;
	const picksFor = (d: ChoiceDef) =>
		d.kind === 'spells' && d.spells?.store === 'choices'
			? []
			: picks.filter((p) => owns(d, p.choiceId) && (d.kind !== 'option' || selectedOption(c, d)));
	const poolOf = (p: (typeof picks)[number]) =>
		spellPool(p, c.sourceIds).sort((a, b) => a.level - b.level || a.name.localeCompare(b.name));
</script>

{#snippet pickBlock(p: (typeof picks)[number])}
	{@const mine = c.spells.filter((s) => s.from === p.choiceId)}
	<div class="card mt-3">
		<p class="font-semibold">
			{p.label}: choose {p.count}
			{p.lists[0] === 'any' ? '' : p.lists.join('/')}
			{p.maxLevel === 0
				? 'cantrips'
				: p.level === p.maxLevel
					? `level ${p.level} spells`
					: 'spells'}
			{p.ritual ? '(rituals)' : ''}
			<span class={mine.length === p.count ? 'ok' : 'warn'}>({mine.length}/{p.count})</span>
		</p>
		<p class="muted text-xs">
			They count as {p.countsAs} spells and use the {p.countsAs}'s spellcasting ability.{p.countsPrepared
				? ' They take the place of prepared spell slots.'
				: ''}
		</p>
		<ul class="mt-2 grid max-h-96 gap-1 overflow-auto sm:grid-cols-2">
			{#each poolOf(p) as s (s.id)}
				{@const on = mine.some((m) => m.name === s.name)}
				{@const source = grantedBy.get(s.name.toLowerCase())}
				<li>
					<label class="flex items-start gap-2">
						<input
							type="checkbox"
							checked={on}
							disabled={!on && !!source}
							onchange={() => toggleCantrip(p.choiceId, s.name, s.level, p.count)}
						/>
						<span>
							{s.name}
							{#if p.maxLevel > 0 && p.level !== p.maxLevel}<span class="badge">
									L{s.level}
								</span>{/if}
							{#each rollChips(s) as chip (chip)}<span class="badge">🎲 {chip}</span>{/each}
							{#if source}<span class="badge">already from {source}</span>{/if}
							<small class="muted block">{s.desc}</small>
						</span>
					</label>
				</li>
			{/each}
		</ul>
	</div>
{/snippet}

{#each defs as d (d.id)}
	<fieldset class="mt-5">
		<legend class="font-semibold">
			{d.label}
			<span class="muted text-sm">
				(level {d.level}{d.kind === 'expertise' ? `, pick ${d.pick}` : ''})
			</span>
		</legend>

		{#if d.kind === 'option'}
			<div class="mt-2 grid gap-2 sm:grid-cols-2">
				{#each d.options as o (o.id)}
					<label class="card cursor-pointer">
						<input
							type="radio"
							name={d.id}
							checked={picked(c, d.id)[0] === o.id}
							onchange={() => setOption(d, o.id)}
						/>
						<b>{o.label}</b>
						{#if o.note}<span class="muted block text-xs">
								{o.note.length > 150 ? o.note.slice(0, 147) + '…' : o.note}
							</span>{/if}
					</label>
				{/each}
			</div>
			{#each picksFor(d) as p (p.choiceId)}{@render pickBlock(p)}{/each}
		{:else if d.kind === 'multi'}
			{@const sel = picked(c, d.id)}
			{@const max = Math.min(pickOf(d, c.level), d.options.length)}
			<p class="muted text-sm" aria-live="polite">
				Choose {max}
				<span class={sel.length === max ? 'ok' : 'warn'}>({sel.length}/{max})</span>
				{d.weapons ? '— you can change these after each Long Rest.' : ''}
			</p>
			<div class="mt-2 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
				{#each d.options as o (o.id)}
					{@const on = sel.includes(o.id)}
					{@const ok = optionAvailable(c, o, sel)}
					<label class={['card', ok || on ? 'cursor-pointer' : 'opacity-50']}>
						<input
							type="checkbox"
							checked={on}
							disabled={!ok && !on}
							onchange={() => toggleMulti(d, o.id)}
						/>
						<b>{o.label}</b>
						{#if o.cost}<span class="badge">{o.cost}</span>{/if}
						{#if o.mastery}<span class="badge">{o.mastery}</span>{/if}
						{#if o.note}<span class="muted block text-xs">{o.note}</span>{/if}
						{#if o.requires && (!ok || on)}<span class={['block text-xs', ok ? 'muted' : 'warn']}>
								Requires {requiresText(o, d)}
							</span>{/if}
					</label>
				{/each}
			</div>
			{#each picksFor(d) as p (p.choiceId)}{@render pickBlock(p)}{/each}
		{:else if d.kind === 'spells'}
			{#if d.spells?.store === 'choices'}
				{@const cfg = d.spells}
				{@const max = pickOf(d, c.level)}
				{@const sel = picked(c, d.id)}
				{@const list = spellPool(
					{
						lists: cfg.lists,
						level: cfg.minLevel,
						maxLevel: cfg.maxLevel === 'caster' ? casterMaxLevel(c.level) : cfg.maxLevel
					},
					c.sourceIds
				).sort((a, b) => a.level - b.level || a.name.localeCompare(b.name))}
				<p class="muted text-sm" aria-live="polite">
					Spells in your spellbook: choose {max}
					<span class={sel.length === max ? 'ok' : 'warn'}>({sel.length}/{max})</span>. You prepare
					spells from this book.
				</p>
				<ul class="card mt-2 grid max-h-96 gap-1 overflow-auto sm:grid-cols-2">
					{#each list as s (s.id)}
						{@const on = sel.includes(s.name)}
						<li>
							<label class="flex items-start gap-2">
								<input type="checkbox" checked={on} onchange={() => toggleBook(d, s.name, max)} />
								<span>
									{s.name} <span class="badge">L{s.level}</span>
									{#each rollChips(s) as chip (chip)}<span class="badge">🎲 {chip}</span>{/each}
								</span>
							</label>
						</li>
					{/each}
				</ul>
			{:else}
				{#each picksFor(d) as p (p.choiceId)}{@render pickBlock(p)}{/each}
			{/if}
		{:else if d.kind === 'skill'}
			{@const opts = skillOptions(c, d, known)}
			{@const sel = picked(c, d.id)}
			<p class="muted text-sm">
				Choose {Math.min(d.pick, opts.length)} skill ({sel.length}/{Math.min(d.pick, opts.length)}).
			</p>
			<div class="mt-2 grid grid-cols-2 gap-1 sm:grid-cols-3">
				{#each opts as sk (sk)}
					<label class="flex items-center gap-2">
						<input
							type="checkbox"
							checked={sel.includes(sk)}
							onchange={() => toggleExpertise(d, sk, d.pick)}
						/>
						{skillName(sk)}
					</label>
				{/each}
			</div>
		{:else}
			{@const opts = expertiseOptions(c, d, proficient)}
			{@const sel = picked(c, d.id)}
			{#if opts.length === 0}
				<p class="muted text-sm">Choose your skill proficiencies first (Skills step).</p>
			{:else}
				<p class="muted text-sm">
					Double your proficiency bonus on {d.pick} skill{d.pick === 1 ? '' : 's'} you are proficient
					in ({sel.length}/{Math.min(d.pick, opts.length)}).
				</p>
				<div class="mt-2 grid grid-cols-2 gap-1 sm:grid-cols-3">
					{#each opts as sk (sk)}
						<label class="flex items-center gap-2">
							<input
								type="checkbox"
								checked={sel.includes(sk)}
								onchange={() => toggleExpertise(d, sk, d.pick)}
							/>
							{skillName(sk)}
						</label>
					{/each}
				</div>
			{/if}
		{/if}
	</fieldset>
{/each}
