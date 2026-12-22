<script lang="ts">
	import { CLASSES, SKILLS, SUBCLASSES, findClass, sourceName } from '../data/content';
	import { CLASS_DESC, SUBCLASS_DESC } from '../data/descriptions';
	import { featureDesc, featureKey } from '../data/featureDescriptions';
	import type { FeatureRef } from '../types';
	import Icon from './Icon.svelte';
	import SourceBadge from './SourceBadge.svelte';

	let {
		classId,
		subclassId = '',
		feature = null
	}: { classId: string; subclassId?: string; feature?: FeatureRef } = $props();

	const cls = $derived(CLASSES.find((k) => k.id === classId));
	const sub = $derived(SUBCLASSES.find((s) => s.id === subclassId && s.classId === classId));
	const feat = $derived(feature && feature.classId === classId ? feature : null);
	const skillCount = $derived(
		cls ? `${cls.skillChoices}${cls.skillOptions === 'any' ? ' (any)' : ''}` : ''
	);
	void SKILLS;
	void findClass;
	void sourceName;
</script>

<div class="stack" aria-live="polite" aria-label="Option details">
	{#if cls}
		<section class="card">
			<p class="muted text-xs uppercase">1 · Class</p>
			<h3 class="display text-2xl"><Icon type="class" id={cls.id} size={2.4} />{cls.name}</h3>
			<p class="my-1"><SourceBadge id={cls.sourceId} /></p>
			<p class="mt-1 text-sm">{CLASS_DESC[cls.id]}</p>
			<ul class="mt-2 list-disc pl-5 text-xs">
				<li>Hit die d{cls.hitDie} · Save {cls.saves.join('/').toUpperCase()}</li>
				<li>Skills: choose {skillCount}</li>
				<li>
					{cls.caster === 'none'
						? 'Not a caster'
						: `Caster ${cls.caster} (${cls.spellAbility?.toUpperCase()})`}
				</li>
			</ul>
		</section>
	{/if}

	<section class="card" class:dim={!sub}>
		<p class="muted text-xs uppercase">2 · Subclass</p>
		{#if sub}
			<h3 class="display text-xl"><Icon type="subclass" id={sub.id} size={2} />{sub.name}</h3>
			<p class="my-1">
				<SourceBadge id={sub.sourceId} /> <span class="badge">from lv {sub.level}</span>
			</p>
			<p class="mt-1 text-sm">
				{SUBCLASS_DESC[sub.name] ?? sub.summary ?? 'No summary available.'}
			</p>
			{#if sub.features?.length}
				<p class="muted mt-1 text-xs">
					Features: {[...new Set(sub.features.map((f) => `${f.name} (lv ${f.level})`))].join(', ')}
				</p>
			{/if}
		{:else}
			<p class="muted text-sm">Hover over / pick a subclass.</p>
		{/if}
	</section>

	<section class="card" class:dim={!feat}>
		<p class="muted text-xs uppercase">3 · Class feature</p>
		{#if feat}
			<h3 class="display text-xl">{feat.name}</h3>
			<p class="my-1"><span class="badge">{cls?.name} · level {feat.level}</span></p>
			<p class="mt-1 text-sm">{featureDesc(feat.name) ?? 'No summary available.'}</p>
			{#if featureKey(feat.name) !== feat.name}<p class="muted text-xs">Varian: {feat.name}</p>{/if}
		{:else}
			<p class="muted text-sm">Hover over / click a feature name in the progression table.</p>
		{/if}
	</section>
</div>

<style>
	.stack {
		display: flex;
		flex-direction: column;
		gap: 0.75rem;
	}
	.dim {
		opacity: 0.8;
	}
</style>
