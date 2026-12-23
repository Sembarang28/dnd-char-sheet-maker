<script lang="ts">
	import { untrack } from 'svelte';
	import { STANDARD_LANGUAGES, findBackground } from '../data/content';
	import { syncBackgroundGear } from '../data/equipment';
	import {
		BG_INFO,
		CLASS_GOLD,
		backgroundTool,
		classLanguages,
		originChoices,
		originEffects,
		resolveOrigin
	} from '../data/origins';
	import { baseSkillProficiencies } from '../rules/engine';
	import { skillChoicePicks } from '../rules/choices';
	import type { Character } from '../types';

	// 'human' = only the Human (Versatile) origin-feat picks, shown in the Species step (no background needed yet).
	let { c = $bindable(), mode = 'full' }: { c: Character; mode?: 'full' | 'human' } = $props();

	const known = $derived(new Set([...baseSkillProficiencies(c), ...skillChoicePicks(c)]));
	const defs = $derived(originChoices(c, known));
	const info = $derived(c.backgroundId ? BG_INFO[c.backgroundId] : undefined);
	const bg = $derived(c.backgroundId ? findBackground(c.backgroundId) : undefined);
	const fx = $derived(originEffects(c));
	const equip = $derived(c.choices?.['origin.bg.equip']?.[0] ?? '');
	const tool = $derived(backgroundTool(c));
	const isHuman = (id: string) => id.startsWith('origin.human.');
	const shown = $derived(defs.filter((d) => (mode === 'human' ? isHuman(d.id) : !isHuman(d.id))));
	const groups = $derived([...new Set(shown.map((d) => d.group))]);

	// Fill defaults whenever the inputs that change the available choices change.
	let sig = '';
	$effect(() => {
		const s = [
			c.backgroundId,
			c.speciesId,
			c.classId,
			c.choices?.['human.versatile']?.[0] ?? '',
			c.choices?.['origin.bg.tool']?.[0] ?? '',
			(c.languages ?? []).join(),
			c.classSkills.join(),
			c.spells
				.filter((x) => x.from)
				.map((x) => x.name)
				.join()
		].join('|');
		if (s === sig || (mode === 'full' && !c.backgroundId)) return;
		sig = s;
		untrack(sync);
	});

	function sync() {
		const next: Character = $state.snapshot(c);
		resolveOrigin(next, known, { keepPartial: true });
		syncBackgroundGear(next);
		if (JSON.stringify(next.choices) !== JSON.stringify(c.choices)) c.choices = next.choices;
		if (JSON.stringify(next.languages) !== JSON.stringify(c.languages))
			c.languages = next.languages;
		if (JSON.stringify(next.equipment) !== JSON.stringify(c.equipment))
			c.equipment = next.equipment;
		if (JSON.stringify(next.attacks) !== JSON.stringify(c.attacks)) c.attacks = next.attacks;
		if (next.currency.gp !== c.currency.gp) c.currency = next.currency;
	}

	function setOne(id: string, v: string) {
		c.choices = { ...c.choices, [id]: [v] };
		sync();
	}
	function toggle(id: string, v: string, max: number) {
		const cur = c.choices?.[id] ?? [];
		const next = cur.includes(v)
			? cur.filter((x) => x !== v)
			: cur.length < max
				? [...cur, v]
				: [...cur.slice(1), v]; // full: the new pick replaces the oldest one
		c.choices = { ...c.choices, [id]: next };
		sync();
	}
	function toggleLang(l: string) {
		const cur = c.languages ?? [];
		c.choices = { ...c.choices, 'origin.languages': ['manual'] };
		c.languages = cur.includes(l) ? cur.filter((x) => x !== l) : [...cur.slice(-1), l];
	}
	function setEquip(o: 'A' | 'B') {
		c.choices = { ...c.choices, 'origin.bg.equip': [o] };
		sync();
	}
	const gearText = $derived(
		info
			? info.gearA
					.map((g) => `${g.kind && tool ? tool : g.name}${g.qty > 1 ? ` ×${g.qty}` : ''}`)
					.join(', ')
			: ''
	);
	const classGold = $derived(CLASS_GOLD[c.classId]);
</script>

{#snippet groupCards()}
	{#each groups as g (g)}
		<section class="card">
			<h3 class="font-semibold">{g}</h3>
			{#each shown.filter((d) => d.group === g && d.id !== 'origin.bg.tool') as d (d.id)}
				<div class="mt-2">
					{#if d.pick === 1 && d.options.length <= 12}
						<label class="text-sm">
							{d.label}
							<select
								class="ml-2"
								value={c.choices?.[d.id]?.[0] ?? ''}
								onchange={(e) => setOne(d.id, e.currentTarget.value)}
							>
								{#each d.options as o (o.id)}<option value={o.id}>{o.label}</option>{/each}
							</select>
						</label>
					{:else}
						{@const sel = c.choices?.[d.id] ?? []}
						<p class="text-sm font-semibold">
							{d.label}
							<span class={sel.length === Math.min(d.pick, d.options.length) ? 'ok' : 'warn'}>
								({sel.length}/{Math.min(d.pick, d.options.length)})
							</span>
						</p>
						<ul class="mt-1 grid max-h-64 gap-1 overflow-auto sm:grid-cols-3">
							{#each d.options as o (o.id)}
								<li>
									<label class="flex items-center gap-2 text-sm">
										<input
											type="checkbox"
											checked={sel.includes(o.id)}
											onchange={() => toggle(d.id, o.id, d.pick)}
										/>
										{o.label}
										{#if o.group && d.options.some((x) => x.group !== o.group)}
											<span class="muted text-xs">
												({o.group === 'Skills' ? 'skill' : 'tool'})
											</span>
										{/if}
									</label>
								</li>
							{/each}
						</ul>
					{/if}
				</div>
			{/each}
		</section>
	{/each}
{/snippet}

{#if mode === 'human'}
	{#if groups.length}<div class="mt-4 grid gap-3">{@render groupCards()}</div>{/if}
{:else if !c.backgroundId}
	<p class="muted mt-4 text-sm">
		Choose a background to see its tool, equipment, feat and languages.
	</p>
{:else if info}
	<div class="mt-4 grid gap-3">
		<section class="card">
			<h3 class="font-semibold">{bg?.name}: tool proficiency</h3>
			{#if info.tool.fixed}
				<p class="text-sm">Proficiency with <b>{info.tool.fixed}</b>.</p>
			{:else}
				{@const d = defs.find((x) => x.id === 'origin.bg.tool')}
				{#if d}
					<label class="text-sm">
						{d.label}
						<select
							class="ml-2"
							value={c.choices?.[d.id]?.[0] ?? ''}
							onchange={(e) => setOne(d.id, e.currentTarget.value)}
						>
							{#each d.options as o (o.id)}<option value={o.id}>{o.label}</option>{/each}
						</select>
					</label>
				{/if}
			{/if}
		</section>

		<section class="card">
			<h3 class="font-semibold">
				Languages
				<span class={(c.languages ?? []).length === 2 ? 'ok' : 'warn'}>
					({(c.languages ?? []).length}/2)
				</span>
			</h3>
			<p class="muted text-xs">
				You know Common plus two languages from the Standard Languages table.
				{#if classLanguages(c.classId).length}Your class also grants {classLanguages(
						c.classId
					).join(', ')}.{/if}
			</p>
			<ul class="mt-2 grid gap-1 sm:grid-cols-3">
				{#each STANDARD_LANGUAGES as l (l)}
					<li>
						<label class="flex items-center gap-2 text-sm">
							<input
								type="checkbox"
								checked={(c.languages ?? []).includes(l)}
								onchange={() => toggleLang(l)}
							/>
							{l}
						</label>
					</li>
				{/each}
			</ul>
			<p class="mt-2 text-sm"><b>Known:</b> {fx.languages.join(', ')}</p>
		</section>

		{@render groupCards()}

		<section class="card">
			<h3 class="font-semibold">Background starting equipment</h3>
			<p class="muted text-xs">
				Separate from your class kit: take this package or 50 gp. The class equipment is chosen in
				the Equipment step{classGold
					? ` (class: ${classGold.A} gp with the kit, or ${classGold.B} gp instead)`
					: ''}.
			</p>
			<div class="mt-2 grid gap-2 sm:grid-cols-2">
				<label class="cursor-pointer rounded border p-2" class:ring-2={equip === 'A'}>
					<input
						type="radio"
						name="bgequip"
						checked={equip === 'A'}
						onchange={() => setEquip('A')}
					/>
					<b>Option A</b> <span class="muted text-xs">+ {info.goldA} gp</span>
					<span class="muted block text-xs">{gearText}</span>
				</label>
				<label class="cursor-pointer rounded border p-2" class:ring-2={equip === 'B'}>
					<input
						type="radio"
						name="bgequip"
						checked={equip === 'B'}
						onchange={() => setEquip('B')}
					/>
					<b>Option B</b> <span class="muted text-xs">{info.goldB} gp</span>
				</label>
			</div>
		</section>

		{#if fx.featLines.length}
			<section class="card">
				<h3 class="font-semibold">Origin feat effects</h3>
				<ul class="mt-1 text-sm">
					{#each fx.featLines as f (f.name + f.source)}
						<li><b>{f.name}</b> ({f.source}): {f.text}</li>
					{/each}
				</ul>
			</section>
		{/if}
	</div>
{/if}
