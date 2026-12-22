<script lang="ts">
	import { resolve } from '$app/paths';
	import { store } from '../../lib/store.svelte';
	import { SOURCES } from '../../lib/data/content';
	import { SCHEMA_VERSION, clearAllLocal, parseImport } from '../../lib/storage';

	let msg = $state('');
	let confirmReset = $state(false);

	function toggle(id: string, on: boolean) {
		const s = store.settings.activeSources.filter((x) => x !== id);
		store.updateSettings({ activeSources: on ? [...s, id] : s });
	}
	function backup() {
		const blob = new Blob(
			[
				JSON.stringify(
					{ schemaVersion: SCHEMA_VERSION, characters: $state.snapshot(store.characters) },
					null,
					2
				)
			],
			{ type: 'application/json' }
		);
		const a = document.createElement('a');
		a.href = URL.createObjectURL(blob);
		a.download = 'dnd-characters-backup.json';
		a.click();
		URL.revokeObjectURL(a.href);
	}
	async function restore(e: Event) {
		const input = e.currentTarget as HTMLInputElement;
		const file = input.files?.[0];
		if (!file) return;
		const res = parseImport(await file.text());
		if ('error' in res) msg = `✖ Import rejected: ${res.error} Your data is unchanged.`;
		else if (
			confirm(
				`Import ${res.characters.length} characters? Characters with the same id will be overwritten.`
			)
		) {
			store.importAll(res.characters);
			msg = `✔ ${res.characters.length} characters imported.`;
		}
		input.value = '';
	}
	function reset() {
		clearAllLocal();
		store.characters = [];
		confirmReset = false;
		msg = 'All local data deleted.';
	}
</script>

<main class="pagebox">
	<h1 class="mb-3 text-2xl font-bold">Settings</h1>
	<div class="grid gap-3">
		<section class="card">
			<h2 class="font-bold">Default content sources</h2>
			{#each SOURCES as s (s.id)}
				<label class="flex items-center gap-2">
					<input
						type="checkbox"
						checked={store.settings.activeSources.includes(s.id)}
						onchange={(e) => toggle(s.id, e.currentTarget.checked)}
					/>
					{s.name} <span class="badge">ruleset {s.ruleset}</span>
				</label>
			{/each}
			<p class="muted text-sm">
				Sources here filter the Codex catalog. Per-character sources are chosen in the wizard.
			</p>
		</section>
		<section class="card">
			<h2 class="font-bold">Backup & restore</h2>
			<p class="warn text-sm">
				Data lives only in this browser and can be lost if storage is cleared or in private mode.
				Back up regularly.
			</p>
			<div class="mt-2 flex flex-wrap items-center gap-3">
				<button class="btn" onclick={backup}>⭳ Back up all characters (JSON)</button>
				<label class="btn">
					⭱ Restore from JSON <input
						type="file"
						accept="application/json"
						class="sr-only"
						onchange={restore}
					/>
				</label>
			</div>
			<p class="muted mt-2 text-sm">
				Schema version: {SCHEMA_VERSION} · {store.characters.length} characters stored.
			</p>
		</section>
		<section class="card">
			<h2 class="font-bold">Reset local data</h2>
			<p class="text-sm">Deletes all characters, drafts, and preferences. Back up first.</p>
			{#if confirmReset}
				<button class="btn danger" onclick={reset}>Yes, delete everything</button>
				<button class="btn" onclick={() => (confirmReset = false)}>Cancel</button>
			{:else}
				<button class="btn danger" onclick={() => (confirmReset = true)}>Reset…</button>
			{/if}
		</section>
		{#if msg}<p role="status">{msg}</p>{/if}
		<a href={resolve('/')}>← Back</a>
	</div>
</main>
