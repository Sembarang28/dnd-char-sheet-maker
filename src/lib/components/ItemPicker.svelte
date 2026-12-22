<script lang="ts">
	import {
		ITEMS,
		ITEM_CATEGORIES,
		formatCost,
		itemSummary,
		itemById,
		type ItemCategory
	} from '../data/items';
	import { addItem, removeItem } from '../data/equipment';
	import type { Character } from '../types';

	let { c = $bindable() }: { c: Character } = $props();

	let q = $state('');
	let cat = $state<'all' | ItemCategory>('all');
	const spend = $derived(c.startingMode === 'gold');
	const list = $derived(
		ITEMS.filter(
			(i) =>
				(cat === 'all' || i.category === cat) &&
				(!q || i.name.toLowerCase().includes(q.toLowerCase()))
		)
	);
	const owned = (id: string) => c.equipment.find((e) => e.itemId === id)?.quantity ?? 0;
	const totalWeight = $derived(c.equipment.reduce((s, i) => s + i.quantity * i.weight, 0));
</script>

<div class="mb-2 flex flex-wrap items-end gap-3">
	<label>Search <input type="search" bind:value={q} /></label>
	<label>
		Category
		<select bind:value={cat}>
			<option value="all">All</option>
			{#each ITEM_CATEGORIES as k (k.id)}<option value={k.id}>{k.icon} {k.label}</option>{/each}
		</select>
	</label>
	<span class="muted ml-auto text-sm">
		Gold: <b class="gold">{+c.currency.gp.toFixed(2)} gp</b>
		{#if spend}· purchases spend gold{:else}· items are free{/if}
	</span>
</div>

<div class="grid items-start gap-3 md:grid-cols-2">
	<ul class="card max-h-96 overflow-auto" aria-label="Item catalog">
		{#each list as i (i.id)}
			<li
				class="flex items-center justify-between gap-2 border-b py-1.5"
				style="border-color: var(--border)"
			>
				<span class="min-w-0">
					<span class="font-medium">{i.name}</span>
					<span class="badge">{ITEM_CATEGORIES.find((k) => k.id === i.category)?.label}</span>
					<span class="muted block text-xs">
						{itemSummary(i)}{itemSummary(i) ? ' · ' : ''}{formatCost(i.cost)} · {i.weight} lb
					</span>
				</span>
				<span class="flex shrink-0 items-center gap-1">
					{#if owned(i.id)}<span class="badge">×{owned(i.id)}</span>{/if}
					<button
						class="btn"
						disabled={spend && c.currency.gp + 1e-9 < i.cost}
						onclick={() => addItem(c, i, { spendGold: spend })}
						aria-label="Add {i.name}"
					>
						+ Add
					</button>
				</span>
			</li>
		{:else}
			<li class="muted">No matching items.</li>
		{/each}
	</ul>

	<div class="card max-h-96 overflow-auto">
		<h3 class="mb-1 font-semibold">Your equipment ({c.equipment.length}) · {totalWeight} lb</h3>
		{#each c.equipment as e (e.id)}
			{@const def = e.itemId ? itemById(e.itemId) : undefined}
			<div class="flex items-center justify-between py-0.5">
				<span>
					{e.name}
					{#if e.quantity > 1}<span class="badge">×{e.quantity}</span>{/if}
					{#if e.notes}<span class="muted block text-xs">{e.notes}</span>{/if}
				</span>
				<button
					class="btn danger"
					aria-label="Remove {e.name}"
					onclick={() =>
						def
							? removeItem(c, def, { refund: spend })
							: (c.equipment = c.equipment.filter((x) => x.id !== e.id))}
				>
					−
				</button>
			</div>
		{:else}
			<p class="muted">Nothing yet.</p>
		{/each}
	</div>
</div>
<p class="muted mt-2 text-xs">
	Weapons add an attack row, armor and shields update your AC. Catalog lists names, costs, weights,
	and mechanical stats only.
</p>

<style>
	.gold {
		color: var(--gold);
	}
</style>
