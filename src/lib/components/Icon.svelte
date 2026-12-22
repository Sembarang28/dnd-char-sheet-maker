<script lang="ts">
	import { BACKGROUND_ICON, CLASS_ICON, SPECIES_ICON, SUBCLASS_ICON } from '../data/icons';
	import { findSubclass } from '../data/content';

	let {
		type,
		id,
		size = 2
	}: {
		type: 'species' | 'background' | 'class' | 'subclass';
		id: string;
		size?: number;
	} = $props();

	const glyph = $derived.by(() => {
		if (type === 'species') return SPECIES_ICON[id];
		if (type === 'background') return BACKGROUND_ICON[id];
		if (type === 'class') return CLASS_ICON[id];
		const s = findSubclass(id);
		return (s && SUBCLASS_ICON[s.name]) ?? (s ? CLASS_ICON[s.classId] : undefined);
	});
</script>

<span
	class="icon"
	aria-hidden="true"
	style="width:{size}rem;height:{size}rem;font-size:{size * 0.55}rem"
>
	{glyph ?? '❖'}
</span>

<style>
	.icon {
		display: inline-grid;
		place-items: center;
		flex: none;
		border-radius: 999px;
		border: 1.5px solid var(--border);
		background: var(--paper);
		vertical-align: middle;
		margin-right: 0.4rem;
		box-shadow: 0 1px 0 rgb(255 255 255 / 0.5) inset;
		line-height: 1;
	}
</style>
