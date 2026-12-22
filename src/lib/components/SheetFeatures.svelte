<script lang="ts" module>
	import { findClass, findSubclass, findBackground } from '../data/content';
	import { featuresUpTo } from '../data/progression';
	import { featureDesc } from '../data/featureDescriptions';
	import { featuresText } from '../data/autofill';
	import { FEATS } from '../data/featDb';
	import type { Character } from '../types';

	export interface FeatItem {
		name: string;
		text: string;
	}
	export interface FeatGroup {
		heading: string;
		items: FeatItem[];
	}

	/** Structured Features & Traits: one group per source with name + one-line effect. */
	export function featureGroups(c: Character): FeatGroup[] {
		const cls = findClass(c.classId);
		const sub = findSubclass(c.subclassId);
		const bg = findBackground(c.backgroundId);
		const groups: FeatGroup[] = [];
		if (cls) {
			const items: FeatItem[] = [];
			for (const r of featuresUpTo(cls.id, c.level))
				for (const n of r.names)
					items.push({ name: `${n} (${r.level})`, text: featureDesc(n) ?? '' });
			groups.push({ heading: `Class: ${cls.name}`, items });
		}
		if (sub && c.level >= sub.level) {
			const items = (sub.features ?? [])
				.filter((f) => f.level <= c.level)
				.map((f) => ({ name: `${f.name} (${f.level})`, text: featureDesc(f.name) ?? '' }));
			groups.push({
				heading: `Subclass: ${sub.name}`,
				items: items.length ? items : [{ name: sub.name, text: sub.summary ?? '' }]
			});
		}
		// Species lines come from the generated text (everything that is not class/subclass/background).
		const skip = (l: string) =>
			(cls && l.startsWith(`${cls.name} `) && /^\D+ \d+:/.test(l)) ||
			l.startsWith('Subclass:') ||
			l.startsWith('Background feat');
		const sp = featuresText(c)
			.split('\n')
			.filter((l) => l.trim() && !skip(l));
		if (sp.length)
			groups.push({
				heading: 'Species',
				items: sp.map((l) => {
					const i = l.indexOf(':');
					const j = l.indexOf(' — ');
					const k = i > 0 && (j < 0 || i < j) ? i : j;
					return k > 0 && k < 40
						? { name: l.slice(0, k), text: l.slice(k + (l[k] === ':' ? 1 : 3)).trim() }
						: { name: '', text: l };
				})
			});
		const feats: FeatItem[] = [];
		if (bg) {
			const f = FEATS.find((x) => x.name === bg.feat);
			feats.push({ name: `${bg.feat} (${bg.name})`, text: f?.desc ?? '' });
		}
		const extra = (c as unknown as { feats?: (string | { name: string })[] }).feats ?? [];
		for (const e of extra) {
			const n = typeof e === 'string' ? e : e.name;
			const f = FEATS.find((x) => x.name === n || x.id === n);
			feats.push({ name: f?.name ?? n, text: f?.desc ?? '' });
		}
		if (feats.length) groups.push({ heading: 'Background & Feats', items: feats });
		return groups.filter((g) => g.items.length);
	}

	export const clip = (s: string, n = 150) =>
		s.length > n ? s.slice(0, n - 1).trimEnd() + '…' : s;
	/** Approximate printed lines an entry takes in the narrow page-1 column. */
	const CHARS = 30;
	const vlines = (s: string) => Math.max(1, Math.ceil(s.length / CHARS));
	export const PAGE1_LINES = 34;

	/** Split groups into page-1 part and overflow part by an estimated line budget. */
	export function splitGroups(groups: FeatGroup[], budget = PAGE1_LINES) {
		const main: FeatGroup[] = [];
		const rest: FeatGroup[] = [];
		let used = 0;
		let full = false;
		for (const g of groups) {
			const m: FeatItem[] = [];
			const r: FeatItem[] = [];
			for (const it of g.items) {
				const cost =
					vlines(`${it.name}${it.text ? ' — ' + clip(it.text) : ''}`) + (m.length ? 0 : 1);
				if (!full && used + cost <= budget) {
					m.push(it);
					used += cost;
				} else {
					full = true;
					r.push(it);
				}
			}
			if (m.length) main.push({ heading: g.heading, items: m });
			if (r.length) rest.push({ heading: g.heading + (m.length ? ' (cont.)' : ''), items: r });
		}
		return { main, rest };
	}

	/** Plain-text split for the customised text mode. */
	export function splitText(text: string, budget = PAGE1_LINES) {
		const lines = text.split('\n');
		let used = 0;
		let i = 0;
		for (; i < lines.length; i++) {
			const cost = vlines(lines[i]);
			if (used + cost > budget) break;
			used += cost;
		}
		return { main: lines.slice(0, i).join('\n'), rest: lines.slice(i).join('\n') };
	}
</script>

<script lang="ts">
	let { c = $bindable(), part }: { c: Character; part: 'main' | 'extra' } = $props();

	const custom = $derived(!!(c as { featuresCustom?: boolean }).featuresCustom);
	const groups = $derived(featureGroups(c));
	const split = $derived(splitGroups(groups));
	const textSplit = $derived(splitText(c.features ?? ''));

	function autogrow(el: HTMLTextAreaElement) {
		const fit = () => {
			el.style.height = 'auto';
			el.style.height = el.scrollHeight + 'px';
		};
		fit();
		el.addEventListener('input', fit);
		return { destroy: () => el.removeEventListener('input', fit) };
	}
	function toCustom() {
		const cc = c as { featuresCustom?: boolean };
		if (!c.features?.trim()) c.features = featuresText(c);
		cc.featuresCustom = true;
	}
	function toGenerated() {
		if (confirm('Switch back to the generated list? Your typed text is kept but not shown.'))
			(c as { featuresCustom?: boolean }).featuresCustom = false;
	}
</script>

{#snippet list(gs: FeatGroup[])}
	{#each gs as g (g.heading)}
		<h4 class="fh">{g.heading}</h4>
		<ul class="fl">
			{#each g.items as it (it.name + it.text)}
				<li>
					{#if it.name}<b>{it.name}</b>{#if it.text}
							&mdash;
						{/if}{/if}{clip(it.text)}
				</li>
			{/each}
		</ul>
	{/each}
{/snippet}

{#if part === 'main'}
	<div class="ft">
		{#if custom}
			<textarea
				class="f area no-print"
				aria-label="Features and traits"
				use:autogrow
				bind:value={c.features}></textarea>
			<pre class="print-only plain">{textSplit.main}{textSplit.rest
					? '\n… continued on page 2'
					: ''}</pre>
			<button class="btn no-print" onclick={toGenerated}>Use generated list</button>
		{:else}
			<div aria-label="Features and traits" role="region">{@render list(split.main)}</div>
			{#if split.rest.length}<p class="cont">
					… continued on page 2 (Additional Features &amp; Traits)
				</p>{/if}
			<button class="btn no-print" onclick={toCustom}>Edit as text</button>
		{/if}
	</div>
{:else}
	<div class="ft">
		{#if custom}
			{#if textSplit.rest}<pre class="print-only plain">{textSplit.rest}</pre>
				<p class="no-print small">Overflow of the Features box shows here when printing.</p>{/if}
		{:else if split.rest.length}
			<div aria-label="Features continued" role="region">{@render list(split.rest)}</div>
		{/if}
		<textarea
			class="f area xtra"
			aria-label="Additional features and traits"
			use:autogrow
			bind:value={c.extraFeatures}></textarea>
	</div>
{/if}

<style>
	.ft {
		display: flex;
		flex-direction: column;
		gap: 4px;
		flex: 1;
	}
	.fh {
		margin: 6px 0 2px;
		font-size: 0.68rem;
		text-transform: uppercase;
		letter-spacing: 0.04em;
		border-bottom: 1px solid #222;
	}
	.fl {
		margin: 0;
		padding-left: 0.9rem;
		font-size: 0.7rem;
		line-height: 1.25;
	}
	.cont {
		font-style: italic;
		font-size: 0.68rem;
		margin: 4px 0 0;
	}
	.plain {
		white-space: pre-wrap;
		font: inherit;
		margin: 0;
		font-size: 0.7rem;
	}
	.print-only {
		display: none;
	}
	.xtra {
		min-height: 5rem;
		overflow: hidden;
		resize: none;
	}
	textarea.area {
		overflow: hidden;
		resize: none;
		background: #dfe4fb;
		color: #111;
		border: 0;
		border-bottom: 1px solid #99a;
		border-radius: 2px;
		padding: 3px 6px;
		width: 100%;
		font-size: 0.8rem;
		min-height: 3.5rem;
	}
	@media print {
		.print-only {
			display: block;
		}
		.xtra {
			background: transparent !important;
		}
	}
</style>
