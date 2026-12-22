<script lang="ts">
	import { SOURCES } from '../../lib/data/content';
</script>

<main class="pagebox">
	<h1 class="mb-3 text-2xl font-bold">About & license</h1>
	<div class="card prose max-w-none" style="color: var(--fg)">
		<p>
			A local-first app for building D&D 5e characters. The UX is inspired by 5e.tools patterns
			(categories, source search/filter, tooltips, local storage); no code, design, or data is
			copied or scraped from there.
		</p>
		<p>
			The dataset contains only <b>option names and mechanical metadata</b> (hit die, save
			proficiencies, skill lists, etc.). Rules text, descriptions, and spell text from the 2024 PHB
			/ XGE are <b>not</b> included. Copyright holder: Wizards of the Coast. Make sure you have permission
			before adding copyrighted content.
		</p>
		<h2>Source manifest</h2>
		<table>
			<thead>
				<tr>
					<th>ID</th><th>Name</th><th>Ruleset</th><th>Dataset version</th><th>Usage limits</th>
				</tr>
			</thead>
			<tbody>
				{#each SOURCES as s (s.id)}
					<tr>
						<td>{s.id}</td><td>{s.name}</td><td>{s.ruleset}</td><td>{s.version}</td><td>
							{s.license}
						</td>
					</tr>
				{/each}
			</tbody>
		</table>
	</div>
</main>
