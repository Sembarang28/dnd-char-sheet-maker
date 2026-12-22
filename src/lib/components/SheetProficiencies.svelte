<script lang="ts">
	import { findBackground } from '../data/content';
	import { KITS } from '../data/kits';
	import { choiceEffects } from '../rules/choices';
	import type { Character } from '../types';

	type Skill = { id: string; name: string; proficient: boolean; expertise: boolean };
	let { c = $bindable(), skills }: { c: Character; skills: Skill[] } = $props();

	const kit = $derived(KITS[c.classId]);
	const fx = $derived(choiceEffects(c));
	// Fields other agents may add (origin data): read whatever exists.
	const bg = $derived(
		findBackground(c.backgroundId) as unknown as Record<string, unknown> | undefined
	);
	const asList = (v: unknown): string[] =>
		Array.isArray(v)
			? v.map(String)
			: typeof v === 'string' && v.trim()
				? v.split(/,\s*/).filter(Boolean)
				: [];
	const uniq = (a: string[]) => [...new Set(a.map((x) => x.trim()).filter(Boolean))];
	const byKind = (k: string) => fx.proficiencies.filter((p) => p.kind === k).map((p) => p.value);

	const armor = $derived(uniq([...asList(kit?.armorProf), ...byKind('armor')]));
	const weapons = $derived(uniq([...asList(kit?.weaponProf), ...byKind('weapon')]));
	const tools = $derived(
		uniq([
			...asList(kit?.toolProf),
			...asList(bg?.toolProficiency ?? bg?.tools ?? bg?.tool),
			...asList((c as unknown as Record<string, unknown>).tools),
			...byKind('tool')
		])
	);
	const languages = $derived(
		uniq([
			'Common',
			...asList((c as unknown as Record<string, unknown>).languages),
			...byKind('language')
		])
	);
	const expertise = $derived(skills.filter((s) => s.expertise).map((s) => s.name));

	// Old auto-generated text contained placeholders; ignore it. Anything else is the player's own notes.
	const legacy = $derived(
		/see the book for tool|Languages: Common \+ 2|^Armor: /m.test(c.otherProf ?? '')
	);
	const notes = $derived(legacy ? '' : (c.otherProf ?? ''));
</script>

<div class="prof" aria-label="Other proficiencies and languages">
	<p><b>Armor:</b> {armor.join(', ') || 'None'}</p>
	<p><b>Weapons:</b> {weapons.join(', ') || 'None'}</p>
	<p><b>Tools:</b> {tools.join(', ') || 'None'}</p>
	<p><b>Languages:</b> {languages.join(', ')}</p>
	{#if expertise.length}<p><b>Expertise:</b> {expertise.join(', ')}</p>{/if}
	{#if fx.resistances.length}<p><b>Resistances:</b> {fx.resistances.join(', ')}</p>{/if}
	{#if fx.stats.darkvision}<p><b>Darkvision:</b> {fx.stats.darkvision} ft</p>{/if}
	<textarea
		class="notes"
		rows="2"
		aria-label="Other proficiencies notes"
		placeholder="Notes"
		value={notes}
		oninput={(e) => (c.otherProf = e.currentTarget.value)}></textarea>
</div>

<style>
	.prof {
		font-size: 0.74rem;
		line-height: 1.3;
	}
	.prof p {
		margin: 0 0 3px;
	}
	.notes {
		width: 100%;
		background: #dfe4fb;
		color: #111;
		border: 0;
		border-bottom: 1px solid #99a;
		font-size: 0.74rem;
		margin-top: 4px;
		padding: 2px 4px;
	}
	@media print {
		.notes:placeholder-shown {
			display: none;
		}
	}
</style>
