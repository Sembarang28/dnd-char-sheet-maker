<script lang="ts">
	import { findClass } from '../data/content';
	import { progressionRows } from '../data/progression';
	import { fmt } from '../rules/engine';
	import { withSubclassNames } from '../data/subclassDb';

	let {
		classId,
		level = 0,
		subclassId = '',
		onhover,
		onpick
	}: {
		classId: string;
		level?: number;
		/** when set, generic "Subclass Feature" rows show the real subclass feature names */
		subclassId?: string;
		onhover?: (f: { name: string; level: number } | null) => void;
		onpick?: (f: { name: string; level: number }) => void;
	} = $props();
	const cls = $derived(findClass(classId));
	const data = $derived(progressionRows(classId));
	const hasSlots = $derived(!!data?.rows.some((r) => r.slots.some(Boolean)));
	const hasPact = $derived(!!data?.rows.some((r) => r.pact));
	const hasCantrips = $derived(!!data?.rows.some((r) => r.cantrips));
	const hasPrepared = $derived(!!data?.rows.some((r) => r.prepared));
	const ord = ['1st', '2nd', '3rd', '4th', '5th', '6th', '7th', '8th', '9th'];
</script>

{#if data && cls}
	<div class="wrap" tabindex="0" role="region" aria-label="{cls.name} progression table">
		<table>
			<caption class="display">{cls.name} — level 1–20 progression</caption>
			<thead>
				<tr>
					<th>Lv</th>
					<th>Prof.</th>
					<th class="feat">Class Features</th>
					{#each data.columns as col (col)}<th>{col}</th>{/each}
					{#if hasCantrips}<th>Cantrips</th>{/if}
					{#if hasPrepared}<th>Prepared</th>{/if}
					{#if hasSlots}{#each ord as o (o)}<th>{o}</th>{/each}{/if}
					{#if hasPact}<th>Pact Slots</th><th>Slot Lv</th>{/if}
				</tr>
			</thead>
			<tbody>
				{#each data.rows as r (r.level)}
					<tr class={[r.level === level && 'now']}>
						<td>{r.level}</td>
						<td>{fmt(r.prof)}</td>
						<td class="feat">
							{#each withSubclassNames(r.features, r.level, subclassId) as name, i (i)}
								<button
									type="button"
									class="fbtn"
									onmouseenter={() => onhover?.({ name, level: r.level })}
									onmouseleave={() => onhover?.(null)}
									onfocus={() => onhover?.({ name, level: r.level })}
									onblur={() => onhover?.(null)}
									onclick={() => onpick?.({ name, level: r.level })}
								>
									{name}
								</button>{i < withSubclassNames(r.features, r.level, subclassId).length - 1
									? ', '
									: ''}
							{:else}—{/each}
						</td>
						{#each r.extras as v, i (i)}<td>{v}</td>{/each}
						{#if hasCantrips}<td>{r.cantrips ?? '—'}</td>{/if}
						{#if hasPrepared}<td>{r.prepared ?? '—'}</td>{/if}
						{#if hasSlots}{#each r.slots as n, i (i)}<td>{n || '—'}</td>{/each}{/if}
						{#if hasPact}<td>{r.pact?.count ?? '—'}</td><td>{r.pact?.level ?? '—'}</td>{/if}
					</tr>
				{/each}
			</tbody>
		</table>
	</div>
	<p class="muted mt-1 text-xs">
		Feature names and mechanical numbers only. Hover or click a feature to read about it. The
		highlighted row is your character's level. Verify details against the source books.
	</p>
{/if}

<style>
	.wrap {
		overflow-x: auto;
		border: 1.5px solid var(--border);
		border-radius: 6px;
		background: var(--card);
	}
	table {
		border-collapse: collapse;
		width: 100%;
		font-size: 0.78rem;
	}
	caption {
		text-align: left;
		padding: 0.4rem 0.6rem;
		font-size: 1.1rem;
	}
	th,
	td {
		padding: 0.25rem 0.5rem;
		text-align: center;
		border-top: 1px solid var(--border);
		white-space: nowrap;
	}
	.feat {
		text-align: left;
		white-space: normal;
		min-width: 14rem;
	}
	.fbtn {
		background: none;
		border: 0;
		padding: 0;
		font: inherit;
		color: inherit;
		cursor: pointer;
		border-bottom: 1px dotted var(--accent);
	}
	.fbtn:hover,
	.fbtn:focus-visible {
		color: var(--accent);
	}
	tbody tr:nth-child(even) {
		background: color-mix(in srgb, var(--border) 14%, transparent);
	}
	tr.now {
		background: color-mix(in srgb, var(--accent) 22%, transparent) !important;
		font-weight: 700;
	}
</style>
