<script lang="ts">
	import { page } from '$app/state';
	import { resolve } from '$app/paths';
	import { onMount } from 'svelte';
	import { store } from '../../../lib/store.svelte';
	import {
		ABILITIES,
		ARMORS,
		SUBCLASSES,
		findBackground,
		findClass,
		findSpecies,
		findSubclass
	} from '../../../lib/data/content';
	import { choiceEffects, masteryFor } from '../../../lib/rules/choices';
	import { attackLine, computeDerived, fmt, validateCharacter } from '../../../lib/rules/engine';
	import { autofill } from '../../../lib/data/autofill';
	import ClassChoices from '../../../lib/components/ClassChoices.svelte';
	import ClassTable from '../../../lib/components/ClassTable.svelte';
	import AbilityBuilder from '../../../lib/components/AbilityBuilder.svelte';
	import AsiPicker from '../../../lib/components/AsiPicker.svelte';
	import SkillPicker from '../../../lib/components/SkillPicker.svelte';
	import ItemPicker from '../../../lib/components/ItemPicker.svelte';
	import SpellPicker from '../../../lib/components/SpellPicker.svelte';
	import SheetFeatures from '../../../lib/components/SheetFeatures.svelte';
	import SheetProficiencies from '../../../lib/components/SheetProficiencies.svelte';
	import type { Character } from '../../../lib/types';

	let c = $state<Character | null>(null);
	let missing = $state(false);
	let status = $state('');
	let editing = $state(false);

	onMount(() => {
		store.init();
		const found = store.repo.get(page.params.id!);
		if (found) c = found;
		else missing = true;
	});

	let timer: ReturnType<typeof setTimeout>;
	$effect(() => {
		if (!c) return;
		const snap = $state.snapshot(c);
		clearTimeout(timer);
		status = 'Saving…';
		timer = setTimeout(() => {
			store.save(snap);
			status = `Saved ${new Date().toLocaleTimeString()}`;
		}, 400);
		return () => clearTimeout(timer);
	});

	const d = $derived(c ? computeDerived(c) : null);
	const issues = $derived(c ? validateCharacter(c) : []);
	const cls = $derived(c ? findClass(c.classId) : undefined);
	const hp = $derived(c && d ? (c.playState.hpCurrent ?? d.hpMax) : 0);
	const subs = $derived(
		c ? SUBCLASSES.filter((s) => s.classId === c!.classId && c!.sourceIds.includes(s.sourceId)) : []
	);
	const weight = $derived(c ? c.equipment.reduce((s, i) => s + i.quantity * i.weight, 0) : 0);
	const grants = $derived(c ? choiceEffects(c).grants : []);
	type SpellRow = {
		id: string;
		name: string;
		level: number;
		prepared: boolean;
		notes: string;
		granted: boolean;
		always: boolean;
		source: string;
		sp: Character['spells'][number] | null;
	};
	const spellsByLevel = $derived(
		Array.from({ length: 10 }, (_, lv): SpellRow[] =>
			[
				...(c?.spells ?? [])
					.filter((s) => s.level === lv)
					.map((s): SpellRow => {
						const g = grants.find((x) => x.name === s.name);
						const src = g?.source ?? s.from ?? '';
						return {
							...s,
							granted: false,
							always: !!g || !!s.from,
							source: src,
							sp: s
						};
					}),
				...grants
					.filter((g) => g.level === lv && !(c?.spells ?? []).some((s) => s.name === g.name))
					.map((g): SpellRow => ({
						id: `grant-${g.name}`,
						name: g.name,
						level: g.level,
						prepared: true,
						notes: g.source,
						granted: true,
						always: true,
						source: g.source,
						sp: null
					}))
			].sort((a, b) => a.name.localeCompare(b.name))
		)
	);
	/** Spellcasting sources with their own ability (class vs species lineage etc.). */
	const castSources = $derived.by(() => {
		if (!d || !c) return [];
		const out: { label: string; ability: string; dc: number; attack: number }[] = [];
		if (d.spell)
			out.push({
				label: cls?.name ?? 'Class',
				ability: d.spell.ability,
				dc: d.spell.dc,
				attack: d.spell.attack
			});
		for (const g of grants) {
			if (!g.ability || !(g.ability in d.mods)) continue;
			if (out.some((o) => o.ability === g.ability)) continue; // same ability = same DC
			const m = d.mods[g.ability as keyof typeof d.mods];
			out.push({ label: g.source, ability: g.ability, dc: 8 + d.prof + m, attack: d.prof + m });
		}
		return out;
	});
	// Optional data supplied by other areas (effects / class-choices agents); render what exists.
	type Extra = {
		resources?: {
			id?: string;
			name: string;
			max?: number | string;
			uses?: number | string;
			recharge?: string;
			per?: string;
		}[];
		attackRiders?: ({ name?: string; text?: string; summary?: string } | string)[];
		extraAttacks?: number;
		attacksPerAction?: number;
	};
	const dx = $derived((d ?? {}) as unknown as Extra);
	const extraAtk = $derived(dx.attacksPerAction ?? (dx.extraAttacks ? dx.extraAttacks + 1 : 0));
	const masteryNames = $derived(
		Object.entries(c?.choices ?? {})
			.filter(([k]) => k.includes('mastery'))
			.flatMap(([, v]) => v)
	);
	const unarmedDie = $derived(
		c?.classId === 'monk' ? (c.level >= 17 ? 12 : c.level >= 11 ? 10 : c.level >= 5 ? 8 : 6) : 0
	);
	const ROWS = [8, 13, 13, 13, 9, 9, 9, 9, 7, 7];
	const colsSpell = [
		[0, 1, 2],
		[3, 4, 5],
		[6, 7, 8, 9]
	];

	function slotTotal(lv: number) {
		if (!d?.spell) return 0;
		if (d.spell.pact) return lv === d.spell.pact.level ? d.spell.pact.count : 0;
		return d.spell.slots[lv - 1] ?? 0;
	}
	function setHp(v: number) {
		if (c && d) c.playState.hpCurrent = Math.max(0, Math.min(d.hpMax, v));
	}
	function addItem() {
		c?.equipment.push({
			id: crypto.randomUUID(),
			name: '',
			quantity: 1,
			weight: 0,
			notes: '',
			equipped: false
		});
	}
	function addAttack() {
		c?.attacks.push({
			id: crypto.randomUUID(),
			name: '',
			ability: '',
			proficient: true,
			dice: '',
			dmgType: '',
			bonus: '',
			damage: ''
		});
	}
	function toggleExpertise(id: string) {
		if (!c) return;
		c.expertise = c.expertise.includes(id)
			? c.expertise.filter((s) => s !== id)
			: [...c.expertise, id];
	}
	function longRest() {
		if (!c) return;
		c.playState.hpCurrent = null;
		c.playState.hitDiceUsed = 0;
		c.playState.slotsUsed = [];
		c.playState.deathFailures = 0;
		c.playState.deathSuccesses = 0;
	}
	function setPips(key: 'deathSuccesses' | 'deathFailures', i: number) {
		if (c) c.playState[key] = c.playState[key] === i + 1 ? i : i + 1;
	}
	function setSlotUsed(lv: number, i: number) {
		if (!c) return;
		const a = [...c.playState.slotsUsed];
		a[lv - 1] = (a[lv - 1] ?? 0) === i + 1 ? i : i + 1;
		c.playState.slotsUsed = a;
	}
	function runAutofill(overwrite: boolean) {
		if (!c) return;
		if (
			overwrite &&
			!confirm(
				'Overwrite abilities, skills, armor, attacks, equipment, spells, and features with recommendations?'
			)
		)
			return;
		c = autofill($state.snapshot(c), { overwrite });
	}
	function exportJson() {
		if (!c) return;
		const blob = new Blob(
			[
				JSON.stringify(
					{ schemaVersion: c.schemaVersion, characters: [$state.snapshot(c)] },
					null,
					2
				)
			],
			{ type: 'application/json' }
		);
		const a = document.createElement('a');
		a.href = URL.createObjectURL(blob);
		a.download = `${c.name || 'character'}.json`;
		a.click();
		URL.revokeObjectURL(a.href);
	}
</script>

<main class="pagebox">
	{#if missing}
		<p>Character not found. <a href={resolve('/')}>Back to the list</a>.</p>
	{:else if c && d}
		<div class="no-print mb-3 flex flex-wrap items-center gap-2">
			<button class="btn" onclick={() => (editing = !editing)}>
				{editing ? '✔ Done editing' : '✎ Edit character & spells'}
			</button>
			<button class="btn" onclick={() => runAutofill(false)}>⚡ Fill empty fields</button>
			<button class="btn" onclick={() => runAutofill(true)}>⚡ Re-run auto-fill (overwrite)</button>
			<button class="btn" onclick={() => window.print()}>🖨 Print / PDF (3 pages)</button>
			<button class="btn" onclick={exportJson}>⭳ Export JSON</button>
			<span class="muted ml-auto text-sm" aria-live="polite">{status}</span>
		</div>

		{#each issues.filter((i) => i.level === 'error') as i, idx (idx)}
			<p class="err no-print">✖ {i.message} (buka mode edit)</p>
		{/each}

		{#if editing}
			<section class="card no-print mb-3" aria-label="Character editor">
				<h2 class="mb-2 font-bold">Edit</h2>
				<div class="grid gap-3 sm:grid-cols-3">
					<label>
						Level (level up)
						<input class="w-full" type="number" min="1" max="20" bind:value={c.level} />
					</label>
					<label>
						Subclass
						<select class="w-full" bind:value={c.subclassId}>
							<option value="">—</option>
							{#each subs as s (s.id)}<option value={s.id}>
									{s.name} (lv {s.level}){s.sourceId === 'xge' ? ' · XGE' : ''}
								</option>{/each}
						</select>
					</label>
					<label>
						Armor
						<select class="w-full" bind:value={c.armorId}>
							{#each ARMORS as a (a.id)}<option value={a.id}>{a.name}</option>{/each}
						</select>
					</label>
					<label class="flex items-end gap-2">
						<input type="checkbox" bind:checked={c.shield} /> Shield (+2 AC)
					</label>
				</div>
				<details class="mt-3">
					<summary class="cursor-pointer font-semibold">Ability scores</summary>
					<div class="mt-2"><AbilityBuilder bind:c /><AsiPicker bind:c /></div>
				</details>
				<details class="mt-3" open>
					<summary class="cursor-pointer font-semibold">Class choices</summary>
					<ClassChoices bind:c />
				</details>
				<details class="mt-3">
					<summary class="cursor-pointer font-semibold">Skill class & expertise</summary>
					<div class="mt-2"><SkillPicker bind:c /></div>
					<p class="mt-2 text-sm">Expertise:</p>
					<div class="flex flex-wrap gap-2">
						{#each d.skills.filter((s) => s.proficient) as s (s.id)}
							<label class="flex items-center gap-1">
								<input
									type="checkbox"
									checked={s.expertise}
									onchange={() => toggleExpertise(s.id)}
								/>
								{s.name}
							</label>
						{/each}
					</div>
				</details>
				<details class="mt-3" open>
					<summary class="cursor-pointer font-semibold">Equipment (item catalog)</summary>
					<div class="mt-2"><ItemPicker bind:c /></div>
				</details>
				<details class="mt-3" open>
					<summary class="cursor-pointer font-semibold">Spells</summary>
					<div class="mt-2"><SpellPicker bind:c /></div>
				</details>
				<details class="mt-3">
					<summary class="cursor-pointer font-semibold">Attacks: automatic ability</summary>
					<table class="mt-2 w-full text-left">
						<thead>
							<tr><th>Nama</th><th>Ability</th><th>Prof</th><th>Dice</th><th>Tipe</th></tr>
						</thead>
						<tbody>
							{#each c.attacks as a (a.id)}
								<tr>
									<td>{a.name}</td>
									<td>
										<select aria-label="Ability {a.name}" bind:value={a.ability}>
											<option value="">manual</option>
											{#each ABILITIES as ab (ab.key)}<option value={ab.key}>
													{ab.key.toUpperCase()}
												</option>{/each}
										</select>
									</td>
									<td>
										<input
											type="checkbox"
											aria-label="Proficient {a.name}"
											bind:checked={a.proficient}
										/>
									</td>
									<td><input class="w-20" aria-label="Dice {a.name}" bind:value={a.dice} /></td>
									<td>
										<input class="w-28" aria-label="Tipe damage {a.name}" bind:value={a.dmgType} />
									</td>
								</tr>
							{/each}
						</tbody>
					</table>
				</details>
				{#each issues as i, idx (idx)}
					<p class={i.level === 'error' ? 'err' : 'warn'}>{i.message}</p>
				{/each}
			</section>
		{/if}

		<details class="card no-print mb-3">
			<summary class="cursor-pointer font-semibold">
				{cls?.name} progression table (levels 1–20)
			</summary>
			<div class="mt-2">
				<ClassTable classId={c.classId} level={c.level} subclassId={c.subclassId} />
			</div>
		</details>

		<!-- ================= HALAMAN 1 ================= -->
		<article class="sheet" aria-label="Character sheet page 1">
			<header class="head">
				<div class="ribbon">
					<input class="f name" aria-label="Character name" bind:value={c.name} />
					<span class="cap">CHARACTER NAME</span>
				</div>
				<div class="hbox">
					<div>
						<input
							class="f"
							readonly
							aria-label="Class and level"
							value="{cls?.name ?? ''} {c.level}{findSubclass(c.subclassId)
								? ` (${findSubclass(c.subclassId)?.name})`
								: ''}"
						/>
						<span class="cap">CLASS & LEVEL</span>
					</div>
					<div>
						<input
							class="f"
							readonly
							aria-label="Background"
							value={findBackground(c.backgroundId)?.name ?? ''}
						/>
						<span class="cap">BACKGROUND</span>
					</div>
					<div>
						<input class="f" aria-label="Player name" bind:value={c.playerName} /><span class="cap">
							PLAYER NAME
						</span>
					</div>
					<div>
						<input
							class="f"
							readonly
							aria-label="Race"
							value={findSpecies(c.speciesId)?.name ?? ''}
						/><span class="cap">RACE / SPECIES</span>
					</div>
					<div>
						<input class="f" aria-label="Alignment" bind:value={c.alignment} /><span class="cap">
							ALIGNMENT
						</span>
					</div>
					<div>
						<input class="f" aria-label="Experience points" bind:value={c.xp} /><span class="cap">
							EXPERIENCE POINTS
						</span>
					</div>
				</div>
			</header>

			<div class="body">
				<div class="left">
					<div class="col abil">
						{#each ABILITIES as { key, name } (key)}
							<div class="abox">
								<span class="lab">{name.toUpperCase()}</span>
								<b class="mod">{fmt(d.mods[key])}</b>
								<span class="oval">{d.abilities[key]}</span>
							</div>
						{/each}
					</div>

					<div class="col">
						<label class="pill">
							<input
								type="checkbox"
								class="box"
								aria-label="Inspiration"
								bind:checked={c.playState.inspiration}
							/>
							<span>INSPIRATION</span>
						</label>
						<div class="pill">
							<span class="box val">{fmt(d.prof)}</span>
							<span>PROFICIENCY BONUS</span>
						</div>
						<section class="panel list" aria-label="Saving throws">
							{#each d.saves as sv (sv.key)}
								<div class="row">
									<span class={['dot', sv.proficient && 'on']}></span>
									<span class="v">{fmt(sv.modifier)}</span>
									<span>{ABILITIES.find((a) => a.key === sv.key)?.name}</span>
								</div>
							{/each}
							<h3 class="cap2">SAVING THROWS</h3>
						</section>
						<section class="panel list" aria-label="Skills">
							{#each d.skills as s (s.id)}
								<div class="row">
									<span class={['dot', s.proficient && 'on', s.expertise && 'exp']}></span>
									<span class="v">{fmt(s.modifier)}</span>
									<span>{s.name} <small>({s.ability.toUpperCase()})</small></span>
								</div>
							{/each}
							<h3 class="cap2">SKILLS</h3>
						</section>
					</div>

					<div class="span2 pill">
						<span class="box val">{d.passivePerception}</span>
						<span>PASSIVE WISDOM (PERCEPTION)</span>
					</div>
					<div class="span2 panel grow">
						<SheetProficiencies bind:c skills={d.skills} />
						<h3 class="cap2">OTHER PROFICIENCIES & LANGUAGES</h3>
					</div>
				</div>

				<div class="col">
					<div class="combat">
						<div class="stat2 shield" title={d.why.ac}><b>{d.ac}</b><span>ARMOR CLASS</span></div>
						<div class="stat2"><b>{fmt(d.initiative)}</b><span>INITIATIVE</span></div>
						<div class="stat2"><b>{d.speed}</b><span>SPEED</span></div>
					</div>

					<div class="panel">
						<div class="small">Hit Point Maximum: <b>{d.hpMax}</b></div>
						<div class="hp">
							<button class="step no-print" aria-label="Kurangi HP" onclick={() => setHp(hp - 1)}>
								−
							</button>
							<input
								class="f big"
								type="number"
								aria-label="Current hit points"
								value={hp}
								onchange={(e) => setHp(+e.currentTarget.value)}
							/>
							<button class="step no-print" aria-label="Add HP" onclick={() => setHp(hp + 1)}>
								+
							</button>
						</div>
						<h3 class="cap2">CURRENT HIT POINTS</h3>
					</div>

					<div class="panel">
						<input
							class="f big"
							type="number"
							min="0"
							aria-label="Temporary hit points"
							bind:value={c.playState.hpTemp}
						/>
						<h3 class="cap2">TEMPORARY HIT POINTS</h3>
					</div>

					<div class="two">
						<div class="panel">
							<div class="small">Total: <b>{c.level}d{d.hitDie}</b></div>
							<label class="small">
								Used
								<input
									class="f"
									style="width:3.5rem"
									type="number"
									min="0"
									max={c.level}
									bind:value={c.playState.hitDiceUsed}
								/>
							</label>
							<h3 class="cap2">HIT DICE</h3>
						</div>
						<div class="panel">
							<div class="pips">
								<span>SUCCESSES</span>
								{#each [0, 1, 2] as i (i)}
									<button
										class={['pip', c.playState.deathSuccesses > i && 'on']}
										aria-label="Death save sukses {i + 1}"
										aria-pressed={c.playState.deathSuccesses > i}
										onclick={() => setPips('deathSuccesses', i)}
									></button>
								{/each}
							</div>
							<div class="pips">
								<span>FAILURES</span>
								{#each [0, 1, 2] as i (i)}
									<button
										class={['pip', c.playState.deathFailures > i && 'on']}
										aria-label="Death save gagal {i + 1}"
										aria-pressed={c.playState.deathFailures > i}
										onclick={() => setPips('deathFailures', i)}
									></button>
								{/each}
							</div>
							<h3 class="cap2">DEATH SAVES</h3>
						</div>
					</div>

					<div class="panel">
						<table class="atk">
							<thead>
								<tr>
									<th>NAME</th><th>ATK BONUS</th><th>DAMAGE/TYPE</th><th class="no-print"></th>
								</tr>
							</thead>
							<tbody>
								{#each c.attacks as a, i (a.id)}
									{@const line = attackLine(a, d.mods, d.prof)}
									<tr>
										<td>
											<input class="f" aria-label="Attack name" bind:value={a.name} />
											{#if masteryFor(c, a.name)}<small class="cap">
													Mastery: {masteryFor(c, a.name)}
												</small>{/if}
										</td>
										<td>
											{#if a.ability}<input
													class="f"
													readonly
													aria-label="Attack bonus"
													value={line.bonus}
												/>
											{:else}<input class="f" aria-label="Attack bonus" bind:value={a.bonus} />{/if}
										</td>
										<td>
											{#if a.ability}<input
													class="f"
													readonly
													aria-label="Damage"
													value={line.damage}
												/>
											{:else}<input class="f" aria-label="Damage" bind:value={a.damage} />{/if}
										</td>
										<td class="no-print">
											<button
												class="step"
												aria-label="Remove attack"
												onclick={() => c!.attacks.splice(i, 1)}
											>
												✕
											</button>
										</td>
									</tr>
								{/each}
							</tbody>
						</table>
						{#if unarmedDie && !c.attacks.some((a) => /unarmed/i.test(a.name))}
							<p class="small" aria-label="Unarmed Strike">
								<b>Unarmed Strike</b> (Martial Arts): {fmt(
									Math.max(d.mods.str, d.mods.dex) + d.prof
								)} to hit, 1d{unarmedDie}{Math.max(d.mods.str, d.mods.dex)
									? fmt(Math.max(d.mods.str, d.mods.dex))
									: ''} bludgeoning
							</p>
						{/if}
						{#if extraAtk > 1}
							<p class="small"><b>Extra Attack:</b> {extraAtk} attacks per Attack action</p>
						{/if}
						{#each dx.attackRiders ?? [] as r, ri (ri)}
							<p class="small">
								{#if typeof r === 'string'}{r}{:else}<b>{r.name ?? ''}</b>
									{r.text ?? r.summary ?? ''}{/if}
							</p>
						{/each}
						{#if masteryNames.length}
							<p class="small"><b>Weapon Mastery:</b> {masteryNames.join(', ')}</p>
						{/if}
						<button class="btn no-print" onclick={addAttack}>+ Attack</button>
						{#if d.spell}
							<p class="small">
								Spell attack {fmt(d.spell.attack)} · Spell save DC {d.spell.dc} (see page 3)
							</p>
						{/if}
						<h3 class="cap2">ATTACKS & SPELLCASTING</h3>
					</div>

					<div class="panel" aria-label="Resources">
						<!-- TODO(lead): swap this placeholder list for ResourceTracker.svelte when the effects agent adds it. -->
						{#if dx.resources?.length}
							<ul class="res">
								{#each dx.resources as r (r.id ?? r.name)}
									<li>
										<b>{r.name}</b>
										{r.max ?? r.uses ?? ''}{r.recharge || r.per ? ` / ${r.recharge ?? r.per}` : ''}
										<span class="boxes">
											{#each Array.from({ length: Math.min(Number(r.max ?? r.uses) || 0, 12) }, (_, i) => i) as i (i)}<span
													class="dot"
												></span>{/each}
										</span>
									</li>
								{/each}
							</ul>
						{:else}
							<p class="small">No tracked resources.</p>
						{/if}
						<h3 class="cap2">RESOURCES</h3>
					</div>

					<div class="panel eq">
						<div class="coins">
							{#each ['cp', 'sp', 'ep', 'gp', 'pp'] as const as k (k)}
								<label>
									<span>{k.toUpperCase()}</span><input
										class="f"
										type="number"
										min="0"
										bind:value={c.currency[k]}
									/>
								</label>
							{/each}
						</div>
						<div>
							<table class="atk">
								<tbody>
									{#each c.equipment as it, i (it.id)}
										<tr>
											<td>
												<input
													class="f"
													aria-label="Item name"
													placeholder="Item"
													bind:value={it.name}
												/>
											</td>
											<td style="width:3rem">
												<input
													class="f"
													aria-label="Quantity"
													type="number"
													min="0"
													bind:value={it.quantity}
												/>
											</td>
											<td style="width:3.2rem">
												<input
													class="f"
													aria-label="Weight (lb)"
													type="number"
													min="0"
													step="0.1"
													bind:value={it.weight}
												/>
											</td>
											<td class="no-print">
												<button
													class="step"
													aria-label="Remove item"
													onclick={() => c!.equipment.splice(i, 1)}
												>
													✕
												</button>
											</td>
										</tr>
									{/each}
								</tbody>
							</table>
							<button class="btn no-print" onclick={addItem}>+ Item</button>
							<div class="small">Qty · lb · total {weight} lb</div>
						</div>
						<h3 class="cap2 eqcap">EQUIPMENT</h3>
					</div>
				</div>

				<div class="col">
					{#each [['personality', 'PERSONALITY TRAITS'], ['ideals', 'IDEALS'], ['bonds', 'BONDS'], ['flaws', 'FLAWS']] as const as [k, label] (k)}
						<div class="panel">
							<textarea class="f area" rows="3" aria-label={label} bind:value={c[k]}></textarea>
							<h3 class="cap2">{label}</h3>
						</div>
					{/each}
					<div class="panel grow">
						<SheetFeatures bind:c part="main" />
						<h3 class="cap2">FEATURES & TRAITS</h3>
					</div>
				</div>
			</div>
			<p class="foot no-print">
				AC: {d.why.ac} · HP: {d.why.hp} <button class="btn" onclick={longRest}>Long rest</button>
			</p>
		</article>

		<!-- ================= HALAMAN 2: LATAR BELAKANG ================= -->
		<article class="sheet page" aria-label="Character sheet page 2">
			<header class="head">
				<div class="ribbon">
					<input class="f name" readonly aria-label="Character name" value={c.name} />
					<span class="cap">CHARACTER NAME</span>
				</div>
				<div class="hbox">
					{#each [['age', 'AGE'], ['height', 'HEIGHT'], ['weight', 'WEIGHT'], ['eyes', 'EYES'], ['skin', 'SKIN'], ['hair', 'HAIR']] as const as [k, label] (k)}
						<div>
							<input class="f" aria-label={label} bind:value={c[k]} /><span class="cap">
								{label}
							</span>
						</div>
					{/each}
				</div>
			</header>
			<div class="p2">
				<div class="panel tall">
					<textarea class="f area" aria-label="Character appearance" bind:value={c.appearance}
					></textarea>
					<h3 class="cap2">CHARACTER APPEARANCE</h3>
				</div>
				<div class="panel">
					<div class="allies">
						<textarea class="f area" aria-label="Allies and organizations" bind:value={c.allies}
						></textarea>
						<div class="symbol">
							<input
								class="f"
								aria-label="Organization name"
								placeholder="Name"
								bind:value={c.symbolName}
							/>
							<div class="symbox"></div>
							<span class="cap">SYMBOL</span>
						</div>
					</div>
					<h3 class="cap2">ALLIES & ORGANIZATIONS</h3>
				</div>
				<div class="panel tall">
					<textarea class="f area" aria-label="Character backstory" bind:value={c.backstory}
					></textarea>
					<h3 class="cap2">CHARACTER BACKSTORY</h3>
				</div>
				<div class="stack">
					<div class="panel grow">
						<SheetFeatures bind:c part="extra" />
						<h3 class="cap2">ADDITIONAL FEATURES & TRAITS</h3>
					</div>
					<div class="panel grow">
						<textarea class="f area" aria-label="Treasure" bind:value={c.treasure}></textarea>
						<h3 class="cap2">TREASURE</h3>
					</div>
				</div>
			</div>
			<div class="panel" style="margin-top:10px">
				<textarea class="f area" rows="4" aria-label="Notes" bind:value={c.notes}></textarea>
				<h3 class="cap2">NOTES</h3>
			</div>
		</article>

		<!-- ================= HALAMAN 3: SPELLS ================= -->
		<article class="sheet page" aria-label="Character sheet page 3: spellcasting">
			<header class="head2">
				<div class="ribbon">
					<b class="f name">{d.spell ? cls?.name : '—'}</b><span class="cap">
						SPELLCASTING CLASS
					</span>
				</div>
				<div class="hbox3">
					<div>
						<b class="f">{d.spell?.ability.toUpperCase() ?? '—'}</b><span class="cap">
							SPELLCASTING ABILITY
						</span>
					</div>
					<div><b class="f">{d.spell?.dc ?? '—'}</b><span class="cap">SPELL SAVE DC</span></div>
					<div>
						<b class="f">{d.spell ? fmt(d.spell.attack) : '—'}</b><span class="cap">
							SPELL ATTACK BONUS
						</span>
					</div>
				</div>
			</header>

			{#if castSources.length > 1 || d.spell?.pact}
				<section class="panel srcs" aria-label="Spellcasting sources">
					{#if d.spell?.pact}
						<p class="small">
							<b>Pact Magic:</b>
							{d.spell.pact.count} slot{d.spell.pact.count === 1 ? '' : 's'} of level {d.spell.pact
								.level} (recharge on a short or long rest)
						</p>
					{/if}
					{#each castSources as o (o.label + o.ability)}
						<p class="small">
							<b>{o.label}</b> ({o.ability.toUpperCase()}): save DC {o.dc}, spell attack {fmt(
								o.attack
							)}
						</p>
					{/each}
				</section>
			{/if}

			<div class="spellgrid">
				{#each colsSpell as col, ci (ci)}
					<div class="scol">
						{#each col as lv (lv)}
							<section
								class={['panel spl', spellsByLevel[lv].length > ROWS[lv] && 'many']}
								aria-label={lv === 0 ? 'Cantrips' : `Spell level ${lv}`}
							>
								<div class="splhead">
									<b class="lvl">{lv}</b>
									{#if lv === 0}
										<span class="cantrips">CANTRIPS</span>
									{:else}
										<span class="slotbox"><small>TOTAL</small><b>{slotTotal(lv) || ''}</b></span>
										<span class={['slots', slotTotal(lv) === 0 && 'none']}>
											<small>{d.spell?.pact ? 'PACT SLOTS EXPENDED' : 'EXPENDED'}</small>
											{#each Array.from({ length: slotTotal(lv) }, (_, i) => i) as i (i)}
												<button
													class={['pip', (c.playState.slotsUsed[lv - 1] ?? 0) > i && 'on']}
													aria-label="Slot level {lv} nomor {i + 1}"
													aria-pressed={(c.playState.slotsUsed[lv - 1] ?? 0) > i}
													onclick={() => setSlotUsed(lv, i)}
												></button>
											{/each}
										</span>
									{/if}
								</div>
								<ul>
									{#each spellsByLevel[lv] as sp (sp.id)}
										<li class="row">
											{#if lv > 0}
												<input
													type="checkbox"
													aria-label="Prepared {sp.name}"
													checked={sp.always ? true : sp.prepared}
													disabled={sp.always}
													title={sp.always ? `Always prepared: ${sp.source}` : undefined}
													onchange={(e) => sp.sp && (sp.sp.prepared = e.currentTarget.checked)}
												/>
											{:else}<span class="dot on"></span>{/if}
											<span class="line">
												{sp.name}
												{#if sp.always}<small class="alw" title={sp.source}>
														(always prepared{sp.source ? `: ${sp.source}` : ''})
													</small>{/if}
											</span>
										</li>
									{/each}
									{#each Array.from({ length: Math.max(0, ROWS[lv] - spellsByLevel[lv].length) }, (_, i) => i) as i (i)}
										<li class="row blank">
											{#if lv > 0}<span class="dot"></span>{:else}<span class="dot off"></span>{/if}
											<span class="line">&nbsp;</span>
										</li>
									{/each}
								</ul>
							</section>
						{/each}
					</div>
				{/each}
			</div>
			<p class="foot no-print">
				Add or remove spells via “Edit character & spells”. Check = prepared; click a slot circle to
				mark it used.
			</p>
		</article>
	{:else}
		<p class="muted">Loading…</p>
	{/if}
</main>

<style>
	.sheet {
		--paper: #fff;
		--ink: #111;
		--panel: #e7e8e6;
		--field: #dfe4fb;
		--line: #222;
		background: var(--paper);
		color: var(--ink);
		border: 2px solid var(--line);
		border-radius: 10px;
		padding: 14px;
		margin-bottom: 16px;
		font-family: ui-sans-serif, system-ui, sans-serif;
		font-size: 0.82rem;
	}
	.sheet :global(h3) {
		margin: 0;
	}
	.cap {
		display: block;
		font-size: 0.65rem;
		letter-spacing: 0.04em;
		margin-top: 2px;
	}
	.cap2 {
		font-size: 0.68rem;
		font-weight: 700;
		text-align: center;
		margin-top: 4px;
		letter-spacing: 0.04em;
	}
	.small {
		font-size: 0.72rem;
		color: #444;
	}
	.sheet .f {
		background: var(--field);
		border: 0;
		border-bottom: 1px solid #99a;
		border-radius: 2px;
		padding: 3px 6px;
		width: 100%;
		color: var(--ink);
		font-size: 0.85rem;
		display: block;
	}
	.sheet b.f {
		min-height: 1.6rem;
		text-align: center;
	}
	.sheet .f.big {
		font-size: 1.4rem;
		text-align: center;
		font-weight: 700;
	}
	.sheet .f.area {
		resize: vertical;
		min-height: 3.5rem;
		height: auto;
	}
	.head,
	.head2 {
		display: grid;
		grid-template-columns: minmax(0, 1fr) minmax(0, 1.9fr);
		gap: 12px;
		margin-bottom: 12px;
	}
	.ribbon,
	.hbox,
	.hbox3 {
		border: 2px solid var(--line);
		border-radius: 8px;
		padding: 10px;
	}
	.ribbon {
		background: var(--panel);
		padding-top: 14px;
	}
	.ribbon .name {
		font-size: 1.1rem;
		font-weight: 700;
		text-align: center;
	}
	.hbox {
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		gap: 8px 12px;
	}
	.hbox3 {
		display: grid;
		grid-template-columns: repeat(3, 1fr);
		gap: 12px;
		background: var(--panel);
		text-align: center;
	}
	.body {
		display: grid;
		grid-template-columns: 2.25fr 1.3fr 1.1fr;
		gap: 10px;
		align-items: stretch;
	}
	.left {
		display: grid;
		grid-template-columns: 92px minmax(0, 1fr);
		gap: 10px;
		align-content: start;
	}
	.span2 {
		grid-column: 1 / -1;
	}
	.col {
		display: flex;
		flex-direction: column;
		gap: 8px;
	}
	.abil {
		background: var(--panel);
		border-radius: 8px;
		padding: 6px;
		gap: 12px;
		align-self: start;
	}
	.abox {
		border: 2px solid var(--line);
		border-radius: 8px;
		background: #fff;
		text-align: center;
		padding: 4px 2px 14px;
		display: grid;
	}
	.abox .lab {
		font-size: 0.6rem;
		font-weight: 700;
	}
	.abox .mod {
		font-size: 1.7rem;
		line-height: 1.2;
	}
	.abox .oval {
		justify-self: center;
		border: 2px solid var(--line);
		border-radius: 999px;
		background: var(--field);
		padding: 0 12px;
		margin-bottom: -22px;
		font-weight: 700;
		position: relative;
		top: 4px;
	}
	.panel {
		background: #fff;
		border: 2px solid var(--line);
		border-radius: 10px;
		padding: 8px;
		break-inside: avoid;
	}
	.panel.grow {
		flex: 1;
		display: flex;
		flex-direction: column;
	}
	.panel.grow .area {
		flex: 1;
	}
	.pill {
		display: flex;
		align-items: center;
		gap: 8px;
		border: 2px solid var(--line);
		border-radius: 999px;
		padding: 4px 10px 4px 4px;
		font-weight: 700;
		font-size: 0.7rem;
		background: #fff;
	}
	.box {
		width: 2.2rem;
		height: 2.2rem;
		border-radius: 999px;
		background: var(--field);
		border: 2px solid var(--line);
		display: grid;
		place-items: center;
		font-size: 1rem;
		flex: none;
	}
	input.box {
		appearance: none;
		cursor: pointer;
	}
	input.box:checked {
		background: var(--line);
	}
	.list .row {
		display: flex;
		align-items: center;
		gap: 6px;
		padding: 1px 0;
		font-size: 0.78rem;
	}
	.row small {
		color: #777;
	}
	.v {
		min-width: 1.8rem;
		text-align: center;
		border-bottom: 1px solid #333;
		font-weight: 600;
	}
	.dot {
		width: 0.8rem;
		height: 0.8rem;
		border-radius: 999px;
		border: 2px solid var(--line);
		flex: none;
		display: inline-block;
	}
	.dot.on {
		background: var(--line);
	}
	.dot.off {
		visibility: hidden;
	}
	.dot.exp {
		box-shadow:
			0 0 0 2px #fff,
			0 0 0 4px var(--line);
	}
	.combat {
		display: grid;
		grid-template-columns: repeat(3, 1fr);
		gap: 8px;
	}
	.stat2 {
		border: 2px solid var(--line);
		border-radius: 10px;
		background: #fff;
		text-align: center;
		padding: 8px 2px 4px;
		display: grid;
	}
	.stat2 b {
		font-size: 1.6rem;
		background: var(--field);
		border-radius: 6px;
		margin: 0 6px 4px;
	}
	.stat2 span {
		font-size: 0.62rem;
		font-weight: 700;
	}
	.stat2.shield {
		border-radius: 14px 14px 40% 40%;
		padding-bottom: 8px;
	}
	.hp {
		display: flex;
		gap: 6px;
		align-items: center;
	}
	.sheet .step {
		border: 1px solid #555;
		background: #fff;
		color: #111;
		border-radius: 4px;
		width: 1.6rem;
		height: 1.6rem;
		cursor: pointer;
	}
	.two {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 8px;
	}
	.pips {
		display: flex;
		align-items: center;
		justify-content: space-between;
		font-size: 0.62rem;
		gap: 4px;
		margin-bottom: 4px;
	}
	.pip {
		width: 1.1rem;
		height: 1.1rem;
		border-radius: 999px;
		border: 2px solid var(--line);
		background: var(--field);
		cursor: pointer;
		padding: 0;
	}
	.pip.on {
		background: var(--line);
	}
	.atk {
		width: 100%;
		border-collapse: separate;
		border-spacing: 0 3px;
	}
	.atk td:nth-child(2) {
		width: 3.8rem;
	}
	.atk th {
		font-size: 0.6rem;
		text-align: left;
		color: #555;
	}
	.eq {
		display: grid;
		grid-template-columns: 3.2rem 1fr;
		gap: 6px;
	}
	.eqcap {
		grid-column: 1 / -1;
	}
	.coins {
		display: flex;
		flex-direction: column;
		gap: 4px;
	}
	.coins span {
		font-size: 0.6rem;
		font-weight: 700;
		display: block;
	}
	.foot {
		margin-top: 8px;
		font-size: 0.72rem;
		color: #555;
	}
	.foot :global(.btn) {
		color: #111;
	}
	/* halaman 2 */
	.p2 {
		display: grid;
		grid-template-columns: 1fr 1.7fr;
		gap: 10px;
	}
	.tall {
		min-height: 22rem;
		display: flex;
		flex-direction: column;
	}
	.tall .area {
		flex: 1;
		min-height: 18rem;
	}
	.stack {
		display: flex;
		flex-direction: column;
		gap: 10px;
	}
	.stack .area {
		min-height: 11rem;
	}
	.allies {
		display: grid;
		grid-template-columns: 1.5fr 1fr;
		gap: 8px;
	}
	.allies .area {
		min-height: 14rem;
	}
	.symbol {
		border: 2px solid var(--line);
		border-radius: 8px;
		padding: 6px;
		background: var(--panel);
		text-align: center;
	}
	.symbox {
		background: #fff;
		border: 2px solid var(--line);
		height: 9rem;
		margin: 6px 0;
	}
	/* halaman 3 */
	.spellgrid {
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		gap: 10px;
		align-items: start;
	}
	.scol {
		display: flex;
		flex-direction: column;
		gap: 8px;
	}
	.spl ul {
		list-style: none;
		padding: 0;
		margin: 4px 0 0;
	}
	.spl .row {
		display: flex;
		gap: 6px;
		align-items: center;
		padding: 1px 0;
	}
	.srcs {
		margin-bottom: 8px;
	}
	.srcs p {
		margin: 0 0 2px;
	}
	.res {
		list-style: none;
		margin: 0;
		padding: 0;
		font-size: 0.74rem;
	}
	.res .boxes {
		display: inline-flex;
		gap: 3px;
		margin-left: 4px;
	}
	.many ul {
		columns: 2;
		column-gap: 8px;
		font-size: 0.68rem;
	}
	.many li {
		break-inside: avoid;
	}
	.alw {
		font-size: 0.55rem;
		color: #555;
	}
	.line {
		flex: 1;
		background: var(--field);
		border-bottom: 1px solid #222;
		padding: 0 4px;
		min-height: 1.25rem;
	}
	.splhead {
		display: flex;
		align-items: center;
		gap: 6px;
		margin-bottom: 4px;
	}
	.lvl {
		font-size: 1.3rem;
		background: #fff;
		border: 2px solid var(--line);
		border-radius: 8px;
		width: 2rem;
		height: 2rem;
		display: grid;
		place-items: center;
		flex: none;
	}
	.cantrips {
		flex: 1;
		text-align: center;
		font-weight: 700;
		border: 2px solid var(--line);
		border-radius: 999px;
		padding: 4px;
	}
	.slotbox {
		display: grid;
		text-align: center;
		min-width: 2.6rem;
		background: var(--field);
		border-radius: 4px;
		padding: 0 4px;
	}
	.slotbox small,
	.slots small {
		font-size: 0.5rem;
		display: block;
	}
	.slots.none {
		visibility: hidden;
	}
	.slots {
		flex: 1;
		display: flex;
		gap: 4px;
		align-items: center;
		flex-wrap: wrap;
		border: 2px solid var(--line);
		border-radius: 999px;
		padding: 2px 8px;
		min-height: 1.8rem;
	}
	@media screen and (max-width: 1000px) {
		.body,
		.p2,
		.head,
		.head2 {
			grid-template-columns: 1fr;
		}
		.spellgrid {
			grid-template-columns: 1fr;
		}
	}
	@media print {
		.sheet {
			border: 0;
			padding: 0;
			margin: 0;
			font-size: 0.7rem;
			break-after: page;
		}
		.sheet:last-of-type {
			break-after: auto;
		}
		:global(main) {
			max-width: none !important;
			padding: 0 !important;
		}
		.sheet .f {
			background: #eef0fc;
		}
	}
</style>
