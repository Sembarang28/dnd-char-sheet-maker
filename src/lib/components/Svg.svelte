<script lang="ts">
	let {
		d,
		size = 18,
		stroke = 1.8,
		color = 'currentColor'
	}: { d: string; size?: number; stroke?: number; color?: string } = $props();
</script>

<svg
	width={size}
	height={size}
	viewBox="0 0 24 24"
	fill="none"
	stroke={color}
	stroke-width={stroke}
	stroke-linecap="round"
	stroke-linejoin="round"
	aria-hidden="true"
	style="flex: none"
>
	<path {d} />
</svg>
