<script lang="ts">
	import { SKILLS, findBackground, findClass } from '../data/content';
	import type { Character } from '../types';

	let { c = $bindable() }: { c: Character } = $props();
	const cls = $derived(findClass(c.classId));
	const bgSkills = $derived<string[]>(findBackground(c.backgroundId)?.skills ?? []);
	const options = $derived(
		!cls
			? []
			: SKILLS.filter(
					(s) =>
						(cls.skillOptions === 'any' || cls.skillOptions.includes(s.id)) &&
						!bgSkills.includes(s.id)
				)
	);
	function toggle(id: string) {
		c.classSkills = c.classSkills.includes(id)
			? c.classSkills.filter((s) => s !== id)
			: [...c.classSkills, id];
	}
</script>

{#if !cls}
	<p class="muted">Choose a class first.</p>
{:else}
	<p>
		Choose {cls.skillChoices} skills ({c.classSkills.length} selected). Background skills:
		<b>{bgSkills.join(', ') || '—'}</b>.
	</p>
	<div class="mt-2 grid grid-cols-2 gap-1 sm:grid-cols-3">
		{#each options as s (s.id)}
			{@const on = c.classSkills.includes(s.id)}
			<label class="flex items-center gap-2">
				<input
					type="checkbox"
					checked={on}
					disabled={!on && c.classSkills.length >= cls.skillChoices}
					onchange={() => toggle(s.id)}
				/>
				{s.name} <span class="muted text-xs">({s.ability.toUpperCase()})</span>
			</label>
		{/each}
	</div>
{/if}
