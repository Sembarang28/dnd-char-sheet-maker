<script lang="ts">
	import type { Resource } from '../rules/effects';

	interface Props {
		resources: Resource[];
		/** playState.resources: used counters by resource id */
		used: Record<string, number>;
		/** called with the new full counters map */
		onchange?: (used: Record<string, number>) => void;
		readonly?: boolean;
	}
	let { resources, used = {}, onchange, readonly = false }: Props = $props();

	const left = (r: Resource) => Math.max(0, r.max - (used[r.id] ?? 0));
	const RECHARGE = { short: 'Short rest', long: 'Long rest', turn: 'Turn' } as const;
	const set = (r: Resource, n: number) =>
		onchange?.({ ...used, [r.id]: Math.min(r.max, Math.max(0, n)) });
	const toggle = (r: Resource, i: number) => {
		// pip i (0-based from the left) is available while i < left
		set(r, i < left(r) ? r.max - i : r.max - i - 1);
	};
	const hint = (r: Resource) =>
		r.recharge === 'long' && r.shortRegain === 'one'
			? 'Long rest (short rest: +1)'
			: RECHARGE[r.recharge];
</script>

{#if resources.length}
	<ul class="resources" aria-label="Class resources">
		{#each resources as r (r.id)}
			<li class={['res', !r.verified && 'unverified']}>
				<span class="lbl">{r.label}</span>
				{#if r.unlimited}
					<span class="unl">Unlimited</span>
				{:else if r.max <= 12}
					<span class="pips" role="group" aria-label="{r.label}: {left(r)} of {r.max}">
						{#each Array.from({ length: r.max }, (_, n) => n) as i (i)}
							<button
								type="button"
								class={['pip', i < left(r) && 'on']}
								disabled={readonly}
								aria-pressed={i < left(r)}
								aria-label="{r.label} use {i + 1}"
								onclick={() => toggle(r, i)}
							></button>
						{/each}
					</span>
				{:else}
					<span class="ctr">
						<button
							type="button"
							disabled={readonly || left(r) <= 0}
							onclick={() => set(r, (used[r.id] ?? 0) + 1)}
							aria-label="Spend one {r.label}"
						>
							-
						</button>
						<output>{left(r)} / {r.max}</output>
						<button
							type="button"
							disabled={readonly || left(r) >= r.max}
							onclick={() => set(r, (used[r.id] ?? 0) - 1)}
							aria-label="Restore one {r.label}"
						>
							+
						</button>
					</span>
				{/if}
				<span class="rc">{hint(r)}</span>
			</li>
		{/each}
	</ul>
{/if}

<style>
	.resources {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		gap: 0.35rem;
	}
	.res {
		display: grid;
		grid-template-columns: 1fr auto auto;
		align-items: center;
		gap: 0.5rem;
		font-size: 0.85rem;
	}
	.unverified .lbl::after {
		content: ' *';
		opacity: 0.6;
	}
	.pips {
		display: inline-flex;
		gap: 0.2rem;
		flex-wrap: wrap;
	}
	.pip {
		width: 1rem;
		height: 1rem;
		border-radius: 50%;
		border: 1.5px solid currentColor;
		background: transparent;
		padding: 0;
		cursor: pointer;
	}
	.pip.on {
		background: currentColor;
	}
	.ctr {
		display: inline-flex;
		align-items: center;
		gap: 0.35rem;
	}
	.rc {
		font-size: 0.7rem;
		opacity: 0.65;
	}
	.unl {
		font-style: italic;
	}
	@media print {
		.pip,
		.ctr button {
			pointer-events: none;
		}
	}
</style>
