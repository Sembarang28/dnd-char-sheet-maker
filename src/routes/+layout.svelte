<script lang="ts">
	import './layout.css';
	import type { Snippet } from 'svelte';
	import { page } from '$app/state';
	import { resolve } from '$app/paths';
	import { onMount } from 'svelte';
	import favicon from '../lib/assets/favicon.svg';
	import { store } from '../lib/store.svelte';
	import { SOURCES } from '../lib/data/content';
	import { UI_PATH } from '../lib/data/uiIcons';
	import Svg from '../lib/components/Svg.svelte';

	let { children }: { children: Snippet } = $props();
	onMount(() => store.init());

	const path = $derived(page.url.pathname);
	const screen = $derived(
		path.startsWith('/characters/new')
			? 'builder'
			: path.startsWith('/reference')
				? 'codex'
				: path === '/'
					? 'home'
					: 'other'
	);
	const pageTitle = $derived(
		screen === 'home'
			? 'Dashboard'
			: screen === 'codex'
				? 'Codex'
				: screen === 'builder'
					? 'Create Character'
					: path.startsWith('/characters/')
						? 'Character Sheet'
						: path.startsWith('/settings')
							? 'Settings'
							: 'About'
	);
	const menu = $derived([
		{ label: 'Dashboard', href: resolve('/'), icon: UI_PATH.home, current: screen === 'home' },
		{
			label: 'Create character',
			href: resolve('/characters/new'),
			icon: UI_PATH.add,
			current: screen === 'builder'
		},
		{ label: 'Codex', href: resolve('/reference'), icon: UI_PATH.book, current: screen === 'codex' }
	]);

	let settingsOpen = $state(false);
	const NOTES: Record<string, string> = {
		phb2024: "Player's Handbook 2024: the core rules.",
		xge: "Xanathar's Guide to Everything (2014 rules): extra subclasses and feats.",
		tce: "Tasha's Cauldron of Everything (2014 rules): Artificer class, subclasses, feats, and spells."
	};
	const SHORT: Record<string, string> = { phb2024: 'PHB 2024', xge: 'XGE', tce: 'TCE' };
	function toggle(id: string) {
		const on = store.settings.activeSources.includes(id);
		const next = on
			? store.settings.activeSources.filter((s) => s !== id)
			: [...store.settings.activeSources, id];
		store.updateSettings({ activeSources: next.length ? next : ['phb2024'] });
	}
</script>

<svelte:head>
	<link rel="icon" href={favicon} />
	<title>{pageTitle} · D&D 5e</title>
</svelte:head>

<div
	class="page"
	style="min-height: 100vh; color: #2b1a10; font-family: Inter, system-ui, sans-serif; font-size: 14px; line-height: 1.5"
>
	<header
		class="no-print"
		style="display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 16px; padding: 14px 32px; background: #3a140f; color: #f6e7c1; border-bottom: 4px double #c9a24b"
	>
		<div style="display: flex; flex-wrap: wrap; align-items: center; gap: 24px">
			<div style="font-family: 'Alegreya SC', Alegreya, serif; font-size: 24px; font-weight: 800">
				{pageTitle}
			</div>
			<nav aria-label="Main menu" style="display: flex; flex-wrap: wrap; gap: 4px">
				{#each menu as x (x.label)}
					<a
						href={x.href}
						aria-current={x.current ? 'page' : undefined}
						style="min-height: 44px; padding: 0 14px; border: 0; border-bottom: 2px solid {x.current
							? '#ffd978'
							: 'transparent'}; background: transparent; color: {x.current
							? '#ffd978'
							: '#e9d6ae'}; font-weight: 600; display: flex; align-items: center; gap: 8px; text-decoration: none; box-sizing: border-box"
					>
						<Svg d={x.icon} />{x.label}
					</a>
				{/each}
			</nav>
		</div>
		<button
			type="button"
			onclick={() => (settingsOpen = true)}
			aria-haspopup="dialog"
			style="display: flex; align-items: center; gap: 8px; min-height: 44px; padding: 0 16px; border-radius: 8px; border: 1px solid #c9a24b; background: transparent; color: #f6e7c1; font-weight: 600"
		>
			<svg
				width="18"
				height="18"
				viewBox="0 0 24 24"
				fill="none"
				stroke="currentColor"
				stroke-width="2"
				stroke-linecap="round"
				aria-hidden="true"
			>
				<path d="M4 7h10M18 7h2M4 17h2M10 17h10" /><circle cx="16" cy="7" r="2" /><circle
					cx="8"
					cy="17"
					r="2"
				/>
			</svg>
			Settings
		</button>
	</header>

	{#if settingsOpen}
		<div
			role="presentation"
			onkeydown={(e) => e.key === 'Escape' && (settingsOpen = false)}
			style="position: fixed; inset: 0; z-index: 10; display: flex; align-items: center; justify-content: center; padding: 16px; background: rgba(5,7,10,0.72)"
		>
			<div
				role="dialog"
				aria-modal="true"
				aria-label="Rule source settings"
				style="width: 460px; max-width: 100%; max-height: 100%; overflow: auto; box-sizing: border-box; padding: 24px; display: flex; flex-direction: column; gap: 12px; border-radius: 16px; background: #f6ebcd; border: 1px solid #8a6a3c"
			>
				<h2 style="margin: 0; font-family: 'Alegreya SC', Alegreya, serif; font-size: 24px">
					Rule Sources
				</h2>
				<p style="margin: 0; color: #5c432d">
					Choose the books used by the character creator and codex.
				</p>
				{#each SOURCES as o (o.id)}
					{@const on = store.settings.activeSources.includes(o.id)}
					<label
						style="display: flex; gap: 12px; align-items: flex-start; padding: 14px; border-radius: 10px; border: 1px solid {on
							? '#7a1f17'
							: '#b59a63'}; cursor: pointer"
					>
						<input
							type="checkbox"
							checked={on}
							onchange={() => toggle(o.id)}
							style="width: 20px; height: 20px; margin: 2px 0 0; accent-color: #7a1f17"
						/>
						<span style="display: flex; flex-direction: column">
							<span style="font-weight: 700">{SHORT[o.id] ?? o.name}</span>
							<span style="font-size: 13px; color: #5c432d">{NOTES[o.id] ?? o.name}</span>
						</span>
					</label>
				{/each}
				<div style="display: flex; flex-wrap: wrap; gap: 16px; font-size: 13px">
					<a href={resolve('/settings')} onclick={() => (settingsOpen = false)}>
						Backup &amp; data
					</a>
					<a href={resolve('/about')} onclick={() => (settingsOpen = false)}>About &amp; license</a>
				</div>
				<button
					type="button"
					onclick={() => (settingsOpen = false)}
					style="align-self: flex-end; min-height: 44px; padding: 0 24px; border: 0; border-radius: 8px; background: #7a1f17; color: #fbf0d4; font-weight: 700"
				>
					Done
				</button>
			</div>
		</div>
	{/if}

	{@render children()}
</div>
