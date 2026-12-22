<script lang="ts">
	// Dadu dekoratif (d20) berbentuk SVG; murni hiasan.
	let {
		size = 64,
		color = '#c0392b',
		n = 20,
		rotate = 0
	}: { size?: number; color?: string; n?: number; rotate?: number } = $props();
</script>

<svg
	class="dice"
	width={size}
	height={size}
	viewBox="0 0 100 100"
	aria-hidden="true"
	style="transform: rotate({rotate}deg)"
>
	<polygon
		points="50,4 92,28 92,72 50,96 8,72 8,28"
		fill={color}
		stroke="rgba(0,0,0,.45)"
		stroke-width="3"
	/>
	<polygon points="50,4 92,28 50,40 8,28" fill="rgba(255,255,255,.22)" />
	<polygon points="8,28 50,40 8,72" fill="rgba(0,0,0,.12)" />
	<polygon points="92,28 50,40 92,72" fill="rgba(0,0,0,.22)" />
	<polygon points="8,72 50,40 92,72 50,96" fill="rgba(255,255,255,.08)" />
	<text
		x="50"
		y="66"
		text-anchor="middle"
		font-size="30"
		font-weight="700"
		fill="#fff"
		font-family="Oswald, sans-serif"
	>
		{n}
	</text>
</svg>
