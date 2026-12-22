<script lang="ts">
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { store } from '../lib/store.svelte';
	import { findBackground, findClass, findSpecies } from '../lib/data/content';
	import { computeDerived } from '../lib/rules/engine';
	import { CLASS_PATH, UI_PATH } from '../lib/data/uiIcons';
	import Svg from '../lib/components/Svg.svelte';

	let confirmId = $state<string | null>(null);
	let notice = $state('');
	const SHORT: Record<string, string> = { phb2024: 'PHB 2024', xge: 'XGE', tce: 'TCE' };

	const rows = $derived(
		[...store.characters]
			.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
			.map((c) => {
				const d = computeDerived(c);
				const cls = findClass(c.classId);
				return {
					c,
					icon: CLASS_PATH[cls?.name ?? ''] ?? UI_PATH.people,
					name: c.name || 'Unnamed',
					info: `Level ${c.level} ${findSpecies(c.speciesId)?.name ?? '?'} ${cls?.name ?? '?'} · ${findBackground(c.backgroundId)?.name ?? '?'}`,
					hp: d.hpMax,
					ac: d.ac,
					src: c.sourceIds.map((s) => SHORT[s] ?? s).join(' + ')
				};
			})
	);

	function remove(id: string, name: string) {
		if (confirmId === id) {
			store.remove(id);
			confirmId = null;
			notice = `${name} deleted.`;
		} else {
			confirmId = id;
			notice = '';
		}
	}
</script>

<main
	style="display: flex; flex-direction: column; gap: 32px; padding: 32px; max-width: 1180px; margin: 0 auto"
>
	<div
		style="display: grid; grid-template-columns: repeat(auto-fit, minmax(300px, 1fr)); gap: 16px"
	>
		<button
			type="button"
			onclick={() => goto(resolve('/characters/new'))}
			style="display: flex; flex-direction: column; gap: 8px; min-height: 180px; justify-content: flex-end; padding: 28px; text-align: left; border-radius: 16px; border: 2px solid #7a1f17; background: #e8cd8f; color: #2b1a10"
		>
			<span style="color: #7a1f17"><Svg d={UI_PATH.add} size={52} /></span>
			<span style="font-family: 'Alegreya SC', Alegreya, serif; font-size: 32px; font-weight: 800">
				Create Character
			</span>
			<span style="color: #3f2c1d">
				Build a character step by step: class, origin, abilities, spells, and equipment.
			</span>
			<span style="color: #7a1f17; font-weight: 700">Start →</span>
		</button>
		<button
			type="button"
			onclick={() => goto(resolve('/reference'))}
			style="display: flex; flex-direction: column; gap: 8px; min-height: 180px; justify-content: flex-end; padding: 28px; text-align: left; border-radius: 16px; border: 2px solid #b59a63; background: #f6ebcd; color: #2b1a10"
		>
			<span style="color: #7a1f17"><Svg d={UI_PATH.book} size={52} /></span>
			<span style="font-family: 'Alegreya SC', Alegreya, serif; font-size: 32px; font-weight: 800">
				Codex
			</span>
			<span style="color: #3f2c1d">
				Read about classes, species, backgrounds, feats, spells, items, actions, and conditions.
			</span>
			<span style="color: #7a1f17; font-weight: 700">Open →</span>
		</button>
	</div>

	<section style="display: flex; flex-direction: column; gap: 12px">
		<h1 style="margin: 0; font-family: 'Alegreya SC', Alegreya, serif; font-size: 28px">
			Your Characters ({rows.length})
		</h1>
		{#if notice}
			<div
				role="status"
				style="padding: 12px 16px; border-radius: 10px; border: 1px solid #2f6b3f; color: #1f5030"
			>
				{notice}
			</div>
		{/if}
		{#if rows.length === 0}
			<div
				style="padding: 32px; text-align: center; border-radius: 12px; border: 1px dashed #8a6a3c; color: #5c432d"
			>
				No characters yet. Choose Create Character to begin.
			</div>
		{/if}
		{#each rows as h (h.c.id)}
			<div
				style="display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 16px; padding: 16px 20px; border-radius: 12px; background: #f6ebcd; border: 1px solid #b59a63"
			>
				<span
					style="display: flex; align-items: center; justify-content: center; width: 52px; height: 52px; border-radius: 50%; border: 2px solid #b59a63; background: #ead9ae; color: #7a1f17"
				>
					<Svg d={h.icon} size={28} />
				</span>
				<div style="flex: 1 1 260px">
					<div
						style="font-family: 'Alegreya SC', Alegreya, serif; font-size: 22px; font-weight: 700"
					>
						{h.name}
					</div>
					<div style="color: #5c432d">{h.info}</div>
				</div>
				<div style="display: flex; gap: 20px; font-weight: 700">
					<span>HP {h.hp}</span>
					<span>AC {h.ac}</span>
					<span style="color: #5c432d; font-weight: 500">{h.src}</span>
				</div>
				<div style="display: flex; gap: 8px">
					<a
						href={resolve('/characters/[id]', { id: h.c.id })}
						style="min-height: 44px; padding: 0 16px; border-radius: 8px; border: 1px solid #8a6a3c; background: transparent; color: #2b1a10; display: flex; align-items: center; text-decoration: none; box-sizing: border-box"
					>
						Edit
					</a>
					<button
						type="button"
						onclick={() => store.duplicate(h.c.id)}
						style="min-height: 44px; padding: 0 16px; border-radius: 8px; border: 1px solid #8a6a3c; background: transparent; color: #2b1a10"
					>
						Duplicate
					</button>
					<button
						type="button"
						onclick={() => remove(h.c.id, h.name)}
						style="min-height: 44px; padding: 0 16px; border-radius: 8px; border: 1px solid #8a2a20; background: transparent; color: #7a1f17"
					>
						{confirmId === h.c.id ? 'Confirm delete?' : 'Delete'}
					</button>
				</div>
			</div>
		{/each}
	</section>
</main>
