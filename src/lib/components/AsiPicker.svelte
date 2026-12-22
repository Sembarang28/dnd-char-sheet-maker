<script lang="ts">
	import { ABILITIES } from '../data/content';
	import {
		ASI_FEAT_ID,
		asiSlots,
		featAbilityOptions,
		pickIncreases,
		slotOptions
	} from '../rules/asi';
	import { defaultAsi } from '../rules/asi';
	import type { AbilityKey, Character } from '../types';

	let { c = $bindable() }: { c: Character } = $props();
	const slots = $derived(asiSlots(c.classId, c.level));

	function setFeat(id: string, featId: string) {
		const opts = featId && featId !== ASI_FEAT_ID ? featAbilityOptions(c, featId) : [];
		c.asi = { ...c.asi, [id]: { featId, abilities: opts.length === 1 ? [opts[0]] : [] } };
	}
	function setAbility(id: string, i: 0 | 1, k: string) {
		const cur = c.asi[id] ?? { featId: '', abilities: [] };
		const a: AbilityKey[] = [...cur.abilities];
		if (k) a[i] = k as AbilityKey;
		else a.splice(i, 1);
		c.asi = { ...c.asi, [id]: { ...cur, abilities: a.filter(Boolean) } };
	}
	const name = (k: AbilityKey) => ABILITIES.find((a) => a.key === k)?.name ?? k;
</script>

{#if slots.length}
	<fieldset class="mt-4 rounded border border-[var(--border,#ccc)] p-3" data-testid="asi-picker">
		<legend class="px-1 font-semibold">Ability Score Improvements</legend>
		<p class="mb-2 text-sm opacity-80">
			Each slot gives +2 to one ability, +1 to two abilities (max 20), or a feat. Level 19 grants an
			Epic Boon (max 30).
			<button type="button" class="underline" onclick={() => (c.asi = defaultAsi(c))}>
				Use recommended picks
			</button>
		</p>
		<div class="grid gap-3 md:grid-cols-2">
			{#each slots as s (s.id)}
				{@const ch = c.asi?.[s.id]}
				{@const opts = slotOptions(c, s.id)}
				<div class="rounded border p-2" data-slot={s.id}>
					<div class="mb-1 text-sm font-semibold">
						Level {s.level} · {s.kind === 'epic' ? 'Epic Boon' : 'Ability Score Improvement'}
					</div>
					<select
						class="w-full"
						aria-label={`Level ${s.level} choice`}
						value={ch?.featId ?? ''}
						onchange={(e) => setFeat(s.id, e.currentTarget.value)}
					>
						<option value="">Choose…</option>
						{#each opts as o (o.id)}
							<option value={o.id} disabled={!!o.blocker && o.id !== ch?.featId}>
								{o.id === ASI_FEAT_ID ? 'Ability Score Improvement (+2 / +1 +1)' : o.name}{o.blocker
									? ` — ${o.blocker}`
									: ''}
							</option>
						{/each}
					</select>
					{#if ch?.featId === ASI_FEAT_ID}
						<div class="mt-1 flex gap-2">
							<select
								class="w-1/2"
								aria-label="First ability"
								value={ch.abilities[0] ?? ''}
								onchange={(e) => setAbility(s.id, 0, e.currentTarget.value)}
							>
								<option value="">Ability…</option>
								{#each ABILITIES as a (a.key)}<option value={a.key}>{a.name}</option>{/each}
							</select>
							<select
								class="w-1/2"
								aria-label="Second ability"
								value={ch.abilities[1] ?? ''}
								onchange={(e) => setAbility(s.id, 1, e.currentTarget.value)}
							>
								<option value="">+2 to first</option>
								{#each ABILITIES.filter((a) => a.key !== ch.abilities[0]) as a (a.key)}
									<option value={a.key}>+1 {a.name}</option>
								{/each}
							</select>
						</div>
					{:else if ch?.featId}
						{@const ab = featAbilityOptions(c, ch.featId)}
						{#if ab.length > 1}
							<select
								class="mt-1 w-full"
								aria-label="Ability to raise"
								value={ch.abilities[0] ?? ''}
								onchange={(e) => setAbility(s.id, 0, e.currentTarget.value)}
							>
								<option value="">Raise which ability (+1)…</option>
								{#each ab as k (k)}<option value={k}>{name(k)}</option>{/each}
							</select>
						{/if}
					{/if}
					{#if ch?.featId}
						<div class="mt-1 text-xs opacity-80">
							{pickIncreases(ch)
								.map(([k, n]) => `${k.toUpperCase()} +${n}`)
								.join(', ') || 'No ability increase'}
						</div>
					{/if}
				</div>
			{/each}
		</div>
	</fieldset>
{/if}
