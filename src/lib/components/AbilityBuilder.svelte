<script lang="ts">
	import {
		ABILITIES,
		STANDARD_ARRAY,
		findBackground,
		findClass,
		standardArrayFor
	} from '../data/content';
	import {
		abilityMod,
		fmt,
		finalAbilities,
		pointBuyCost,
		pointBuyTotal,
		POINT_BUY_BUDGET,
		roll4d6DropLowest
	} from '../rules/engine';
	import type { AbilityKey, AbilityMethod, Character } from '../types';

	let { c = $bindable() }: { c: Character } = $props();
	const fin = $derived(finalAbilities(c));
	const bg = $derived(findBackground(c.backgroundId));
	const spent = $derived(pointBuyTotal(c.baseAbilities));

	function setMethod(m: AbilityMethod) {
		c.abilityMethod = m;
		if (m === 'standard') clearArray();
		if (m === 'pointbuy') c.baseAbilities = { str: 8, dex: 8, con: 8, int: 8, wis: 8, cha: 8 };
		if (m === 'roll') rollAll();
		if (m === 'manual') c.baseAbilities = { str: 10, dex: 10, con: 10, int: 10, wis: 10, cha: 10 };
	}
	/** Standard array: 0 = not assigned yet. */
	function clearArray() {
		c.baseAbilities = { str: 0, dex: 0, con: 0, int: 0, wis: 0, cha: 0 };
	}
	/** Picking a value already used by another ability clears that ability. */
	function assign(key: AbilityKey, value: number) {
		if (value > 0)
			for (const { key: other } of ABILITIES)
				if (other !== key && c.baseAbilities[other] === value) c.baseAbilities[other] = 0;
		c.baseAbilities[key] = value;
	}
	const holder = (key: AbilityKey, v: number) =>
		ABILITIES.find((a) => a.key !== key && c.baseAbilities[a.key] === v)?.key;
	const unused = $derived(
		STANDARD_ARRAY.filter((v) => !ABILITIES.some((a) => c.baseAbilities[a.key] === v))
	);
	function rollAll() {
		for (const { key } of ABILITIES) c.baseAbilities[key] = roll4d6DropLowest();
	}
	function setBonus(plus2: string, plus1: string) {
		const b: Record<string, number> = {};
		if (plus2) b[plus2] = 2;
		if (plus1 && plus1 !== plus2) b[plus1] = 1;
		c.bgBonus = b;
	}
	const plus2 = $derived(Object.entries(c.bgBonus).find(([, v]) => v === 2)?.[0] ?? '');
	const plus1 = $derived(Object.entries(c.bgBonus).find(([, v]) => v === 1)?.[0] ?? '');
</script>

<fieldset class="mb-3">
	<legend class="font-semibold">Ability score method</legend>
	<div class="flex flex-wrap gap-3">
		{#each [['standard', 'Standard array'], ['pointbuy', 'Point buy'], ['roll', 'Roll 4d6 (drop lowest)'], ['manual', 'Manual']] as [m, label] (m)}
			<label class="flex items-center gap-1">
				<input
					type="radio"
					name="method"
					value={m}
					checked={c.abilityMethod === m}
					onchange={() => setMethod(m as AbilityMethod)}
				/>
				{label}
			</label>
		{/each}
	</div>
</fieldset>

{#if c.abilityMethod === 'standard'}
	<p class="mb-2 text-sm" aria-live="polite">
		Remaining values: <b>{unused.length ? unused.join(', ') : 'all assigned ✔'}</b>
		<button class="btn ml-2" onclick={clearArray}>Clear all</button>
		{#if standardArrayFor(c.classId)}
			<button class="btn ml-2" onclick={() => (c.baseAbilities = standardArrayFor(c.classId)!)}>
				Use the book's array for {findClass(c.classId)?.name}
			</button>
		{/if}
	</p>
{/if}
{#if c.abilityMethod === 'pointbuy'}
	<p class:err={spent > POINT_BUY_BUDGET}>Points spent: {spent} / {POINT_BUY_BUDGET}</p>
{/if}
{#if c.abilityMethod === 'roll'}
	<button class="btn mb-2" onclick={rollAll}>Re-roll</button>
{/if}

<table class="w-full text-left">
	<thead>
		<tr><th>Ability</th><th>Base</th><th>BG bonus</th><th>Final</th><th>Mod</th></tr>
	</thead>
	<tbody>
		{#each ABILITIES as { key, name } (key)}
			<tr>
				<th scope="row" class="font-normal"><label for="ab-{key}">{name}</label></th>
				<td>
					{#if c.abilityMethod === 'standard'}
						<select
							id="ab-{key}"
							value={c.baseAbilities[key]}
							onchange={(e) => assign(key, +e.currentTarget.value)}
						>
							<option value={0}>— empty —</option>
							{#each STANDARD_ARRAY as v (v)}
								{@const h = holder(key, v)}
								<option value={v}>{v}{h ? ` (used by ${h.toUpperCase()} → will move)` : ''}</option>
							{/each}
						</select>
					{:else if c.abilityMethod === 'pointbuy'}
						<select id="ab-{key}" bind:value={c.baseAbilities[key]}>
							{#each [8, 9, 10, 11, 12, 13, 14, 15] as v (v)}
								<option value={v}>{v} (biaya {pointBuyCost(v)})</option>
							{/each}
						</select>
					{:else}
						<input
							id="ab-{key}"
							type="number"
							min="1"
							max="20"
							class="w-20"
							bind:value={c.baseAbilities[key]}
							readonly={c.abilityMethod === 'roll'}
						/>
					{/if}
				</td>
				<td>{c.bgBonus[key] ? `+${c.bgBonus[key]}` : '—'}</td>
				<td><b>{c.baseAbilities[key] ? fin[key] : '—'}</b></td>
				<td>{c.baseAbilities[key] ? fmt(abilityMod(fin[key])) : '—'}</td>
			</tr>
		{/each}
	</tbody>
</table>

{#if bg}
	<fieldset class="mt-4">
		<legend class="font-semibold">Ability bonus from background {bg.name}</legend>
		<div class="flex flex-wrap items-center gap-3">
			<label>
				+2 to
				<select value={plus2} onchange={(e) => setBonus(e.currentTarget.value, plus1)}>
					<option value="">—</option>
					{#each bg.abilities as a (a)}<option value={a}>{a.toUpperCase()}</option>{/each}
				</select>
			</label>
			<label>
				+1 to
				<select value={plus1} onchange={(e) => setBonus(plus2, e.currentTarget.value)}>
					<option value="">—</option>
					{#each bg.abilities as a (a)}<option value={a}>{a.toUpperCase()}</option>{/each}
				</select>
			</label>
			<button
				class="btn"
				onclick={() => (c.bgBonus = Object.fromEntries(bg.abilities.map((a) => [a, 1])))}
			>
				+1 / +1 / +1
			</button>
		</div>
	</fieldset>
{/if}
