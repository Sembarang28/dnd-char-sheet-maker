<script lang="ts">
	import {
		BACKGROUNDS,
		CLASSES,
		SKILLS,
		SPECIES,
		SUBCLASSES,
		findClass,
		sourceName
	} from '../data/content';
	import {
		BACKGROUND_DESC,
		CLASS_DESC,
		SPECIES_DESC,
		SPELL_FALLBACK,
		SUBCLASS_DESC
	} from '../data/descriptions';
	import Icon from './Icon.svelte';
	import SourceBadge from './SourceBadge.svelte';

	export type Preview = {
		type: 'species' | 'background' | 'class' | 'subclass';
		id: string;
	} | null;
	let {
		preview,
		empty = 'Hover an option to read about it.'
	}: { preview: Preview; empty?: string } = $props();

	const skillName = (id: string) => SKILLS.find((s) => s.id === id)?.name ?? id;
	const info = $derived.by(() => {
		if (!preview) return null;
		if (preview.type === 'species') {
			const s = SPECIES.find((x) => x.id === preview.id);
			return (
				s && {
					title: s.name,
					kind: 'Species',
					sourceId: s.sourceId,
					text: SPECIES_DESC[s.id],
					facts: [`Size:  ${s.size}`, `Speed: ${s.speed} ft`]
				}
			);
		}
		if (preview.type === 'background') {
			const b = BACKGROUNDS.find((x) => x.id === preview.id);
			return (
				b && {
					title: b.name,
					kind: 'Background',
					sourceId: b.sourceId,
					text: BACKGROUND_DESC[b.id],
					facts: [
						`Ability: ${b.abilities.join(' / ').toUpperCase()}`,
						`Skill: ${b.skills.map(skillName).join(', ')}`,
						`Feat: ${b.feat}`
					]
				}
			);
		}
		if (preview.type === 'class') {
			const k = CLASSES.find((x) => x.id === preview.id);
			return (
				k && {
					title: k.name,
					kind: 'Class',
					sourceId: k.sourceId,
					text: CLASS_DESC[k.id],
					facts: [
						`Hit die: d${k.hitDie}`,
						`Saving throw: ${k.saves.join(' / ').toUpperCase()}`,
						`Skills: choose ${k.skillChoices}${k.skillOptions === 'any' ? ' (any)' : ''}`,
						k.caster === 'none'
							? 'Not a caster'
							: `Caster: ${k.caster}${k.spellAbility ? ` (${k.spellAbility.toUpperCase()})` : ''}`
					]
				}
			);
		}
		const s = SUBCLASSES.find((x) => x.id === preview.id);
		return (
			s && {
				title: s.name,
				kind: `Subclass ${findClass(s.classId)?.name ?? ''}`,
				sourceId: s.sourceId,
				text: SUBCLASS_DESC[s.name] ?? s.summary,
				facts: [`Chosen at level ${s.level}`, `Source: ${sourceName(s.sourceId)}`]
			}
		);
	});
</script>

<aside class="card" aria-live="polite" aria-label="Option details">
	{#if info}
		<p class="muted text-xs uppercase">{info.kind}</p>
		<h3 class="display text-2xl">
			{#if preview}<Icon type={preview.type} id={preview.id} size={2.6} />{/if}{info.title}
		</h3>
		<p class="my-1"><SourceBadge id={info.sourceId} /></p>
		<p class="mt-2">{info.text ?? SPELL_FALLBACK}</p>
		<ul class="mt-3 list-disc pl-5 text-sm">
			{#each info.facts as f (f)}<li>{f}</li>{/each}
		</ul>
	{:else}
		<p class="muted">{empty}</p>
	{/if}
</aside>
