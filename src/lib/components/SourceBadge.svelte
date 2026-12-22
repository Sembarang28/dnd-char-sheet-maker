<script lang="ts">
	import { SOURCES } from '../data/content';
	let { id }: { id: string } = $props();
	const src = $derived(SOURCES.find((s) => s.id === id));
</script>

<span class="badge" title={src?.name}>
	{id === 'phb2024' ? 'PHB 2024' : id === 'xge' ? 'XGE · 2014' : id === 'tce' ? 'TCE · 2014' : id}
</span>
