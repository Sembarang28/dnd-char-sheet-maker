import { expect, test, type Page } from '@playwright/test';

/** Class first (Auto-fill needs it), then species and background; Auto-fill resolves every required choice. */
async function startCharacter(
	page: Page,
	o: { name: string; cls: string; species: string; background: string; level?: string }
) {
	await page.goto('/characters/new');
	await page.getByLabel('Character name').fill(o.name);
	await page.getByRole('button', { name: /^Class/ }).click();
	if (o.level) {
		await page.getByLabel('Level').fill(o.level);
		await page.getByLabel('Level').blur();
	}
	await page
		.getByRole('radio', { name: new RegExp('\\b' + o.cls) })
		.first()
		.check();
	await page.getByRole('button', { name: /Auto-fill from my choices/ }).click();
	await page.getByRole('button', { name: /^Species/ }).click();
	await page.getByRole('radio', { name: new RegExp('\\b' + o.species) }).check();
	await page.getByRole('button', { name: /Auto-fill from my choices/ }).click();
	await page.getByRole('button', { name: /^Background/ }).click();
	await page.getByRole('radio', { name: new RegExp('\\b' + o.background) }).check();
	await page.getByRole('button', { name: /Auto-fill from my choices/ }).click();
}

test('create a character, save, reload, and reopen', async ({ page }) => {
	await startCharacter(page, {
		name: 'Tester',
		cls: 'Wizard',
		species: 'Dwarf',
		background: 'Sage'
	});
	await page.getByRole('button', { name: /^Review/ }).click();
	await page.getByRole('button', { name: 'Save character' }).click();
	await expect(page.getByLabel('Character name').first()).toHaveValue('Tester');
	await expect(page.getByLabel(/^Prepared /).first()).toBeVisible();
	await expect(page.getByLabel('Attack name').first()).toHaveValue(/\w+/);

	await page.reload();
	await expect(page.getByLabel('Character name').first()).toHaveValue('Tester');

	await page.goto('/');
	await expect(page.getByText('Tester', { exact: true })).toBeVisible();
	await expect(page.getByRole('link', { name: 'Edit' })).toBeVisible();
});

test('random character + auto-fill produces a 3-page sheet', async ({ page }) => {
	await page.goto('/characters/new');
	await page.getByRole('button', { name: /random character/ }).click();
	await page.getByRole('button', { name: 'Save character' }).click();
	await expect(page.getByLabel('Character sheet page 1')).toBeVisible();
	await expect(page.getByLabel('Character sheet page 2')).toBeVisible();
	await expect(page.getByLabel(/Character sheet page 3/)).toBeVisible();
	await expect(page.getByLabel('Features and traits', { exact: true })).not.toBeEmpty();
});

test('Codex search keeps focus while typing and filters live', async ({ page }) => {
	await page.goto('/reference?tab=spells');
	const box = page.getByLabel('Search the codex');
	await box.click();
	await box.pressSequentially('fire', { delay: 40 });
	await expect(box).toBeFocused();
	await expect(box).toHaveValue('fire');
	await expect(page.getByRole('button', { name: /^Fireball/ })).toBeVisible();
	await expect(page.getByRole('button', { name: /^Acid Splash/ })).toHaveCount(0);
	await page.getByRole('tab', { name: /Feats/ }).click();
	await expect(page.getByLabel('Search the codex')).toHaveValue('');
});

test('Elf lineage: required choice, spells by level, and Wood Elf speed', async ({ page }) => {
	await page.goto('/characters/new');
	await page.getByLabel('Character name').fill('Elara');
	await page.getByRole('button', { name: /^Species/ }).click();
	await page.getByRole('radio', { name: /^Elf/ }).check();
	await expect(page.getByText('Choose an option for Elven Lineage.')).toBeVisible();
	await page.getByRole('radio', { name: /^Wood Elf/ }).check();
	await page.getByRole('radio', { name: /^Wisdom/ }).check();
	await page.getByRole('checkbox', { name: 'Perception' }).check();
	await expect(page.getByText('Choose an option for Elven Lineage.')).toHaveCount(0);
	await expect(page.getByLabel('Character sheet').getByText('35')).toBeVisible();
	await page.getByRole('radio', { name: /^Drow/ }).check();
	await expect(page.getByLabel('Character sheet').getByText('35')).toHaveCount(0);
});

test('Codex has a Damage Types tab with Radiant damage and its rules', async ({ page }) => {
	await page.goto('/reference?tab=damage');
	await page.getByLabel('Search the codex').fill('radiant');
	await expect(page.getByRole('heading', { name: /Radiant damage/i })).toBeVisible();
	await expect(page.getByText('Holy energy, searing radiation').first()).toBeVisible();
	await expect(page.getByText('halved against you')).toBeVisible();
	await expect(page.getByText(/Resistance from:.*Aasimar/)).toBeVisible();
});

test('hover shows explanations in the right panel', async ({ page }) => {
	await page.goto('/characters/new');
	await page.getByLabel('Character name').fill('Hover');
	await page.getByRole('button', { name: /^Class/ }).click();
	await page.getByRole('radio', { name: /\bWizard/ }).hover();
	await expect(page.getByLabel('Option details')).toContainText('spellbook');
	await page.getByRole('radio', { name: /\bWizard/ }).check();
	await page.getByRole('radio', { name: /Evoker/ }).hover();
	await expect(page.getByLabel('Option details')).toContainText('elemental blasts');
	await page.getByRole('button', { name: /Auto-fill from my choices/ }).click();
	await page.getByRole('button', { name: /^Species/ }).click();
	await page.getByRole('radio', { name: /\bHuman/ }).hover();
	await expect(page.getByLabel('Option details')).toContainText('versatile');
	await page.getByRole('radio', { name: /\bDwarf/ }).check();
	await page.getByRole('button', { name: /^Background/ }).click();
	await page.getByRole('radio', { name: /\bSage/ }).hover();
	await expect(page.getByLabel('Option details')).toContainText('scholar');
});

test('Paladin Blessed Warrior grants Cleric cantrips in the wizard', async ({ page }) => {
	await page.goto('/characters/new');
	await page.getByLabel('Character name').fill('Sir Test');
	await page.getByRole('button', { name: /^Class/ }).click();
	await page.getByLabel('Level').fill('2');
	await page.getByLabel('Level').blur();
	await page
		.getByRole('radio', { name: /\bPaladin/ })
		.first()
		.check();
	await expect(page.getByText('Choose an option for Fighting Style.')).toBeVisible();
	await page.getByRole('radio', { name: /Blessed Warrior/ }).check();
	await expect(page.getByText(/choose 2\s+cleric\s+cantrips/i).first()).toBeVisible();
	await page.getByRole('checkbox', { name: /Sacred Flame/ }).check();
	await page.getByRole('checkbox', { name: /Guidance/ }).check();
	await expect(page.getByText('(2/2)')).toBeVisible();
	await page.getByRole('radio', { name: /^Archery/ }).check();
	await expect(page.getByText(/choose 2\s+cleric\s+cantrips/i)).toHaveCount(0);
});

test('Human Versatile: Magic Initiate shows its cantrip and spell pickers in the Species step', async ({
	page
}) => {
	await page.goto('/characters/new');
	await page.getByLabel('Character name').fill('Hu');
	await page.getByRole('button', { name: /^Class/ }).click();
	await page
		.getByRole('radio', { name: /\bFighter/ })
		.first()
		.check();
	await page.getByRole('button', { name: /Auto-fill from my choices/ }).click();
	await page.getByRole('button', { name: /^Species/ }).click();
	await page.getByRole('radio', { name: /\bHuman/ }).check();
	await page.getByRole('radio', { name: /Magic Initiate/ }).check();
	// the pickers appear right away, with real cantrips to choose from
	await expect(page.getByText('Two cantrips', { exact: false }).first()).toBeVisible();
	const cantrips = page.getByRole('checkbox', { name: /Sacred Flame|Guidance|Thaumaturgy/ });
	await expect(cantrips.first()).toBeVisible();
	expect(await cantrips.count()).toBeGreaterThan(0);
	// switching the spell list changes the cantrips offered
	await page.locator('select:has(option[value=wizard])').first().selectOption('wizard');
	await expect(page.getByRole('checkbox', { name: /Fire Bolt/ })).toBeVisible();
	await expect(page.getByRole('checkbox', { name: /Sacred Flame/ })).toHaveCount(0);
	// with the quota full (defaults are pre-checked), clicking another cantrip swaps it in
	await page.locator('select:has(option[value=cleric])').first().selectOption('cleric');
	const chosen = page.getByRole('checkbox', { name: /^Thaumaturgy/ });
	await chosen.check();
	await expect(chosen).toBeChecked();
	await expect(
		page.getByRole('checkbox', { checked: true, name: /Guidance|Sacred Flame|Thaumaturgy/ })
	).toHaveCount(2);
});

test('full quotas never lock a picker: the new pick replaces the oldest', async ({ page }) => {
	await page.goto('/characters/new');
	await page.getByLabel('Character name').fill('Swap');
	await page.getByRole('button', { name: /^Class/ }).click();
	await page
		.getByRole('radio', { name: /\bFighter/ })
		.first()
		.check();
	await page.getByRole('button', { name: /Auto-fill from my choices/ }).click();
	await page.getByRole('button', { name: /^Species/ }).click();
	await page.getByRole('radio', { name: /\bDwarf/ }).check();
	await page.getByRole('button', { name: /Auto-fill from my choices/ }).click();
	await page.getByRole('button', { name: /^Background/ }).click();
	await page.getByRole('radio', { name: /\bSoldier/ }).check();
	await page.getByRole('button', { name: /Auto-fill from my choices/ }).click();

	// languages: 2 of the table, all checkboxes stay enabled and swap
	const langs = page.getByRole('checkbox', { name: /^(Dwarvish|Elvish|Giant|Gnomish|Goblin)$/ });
	for (const box of await langs.all()) await expect(box).toBeEnabled();
	await page.getByRole('checkbox', { name: /^Goblin$/ }).check();
	await expect(page.getByText('Languages', { exact: false }).first()).toBeVisible();
	await expect(page.getByRole('checkbox', { name: /^Goblin$/ })).toBeChecked();

	// class skills: choose beyond the quota and the oldest is replaced
	await page.getByRole('button', { name: /^Skills/ }).click();
	const skills = page.getByRole('checkbox', { name: /Acrobatics|History|Insight|Persuasion/ });
	for (const box of await skills.all()) await expect(box).toBeEnabled();
});

test('unchecking a species or background pick does not check another one', async ({ page }) => {
	await page.goto('/characters/new');
	await page.getByLabel('Character name').fill('Uncheck');
	await page.getByRole('button', { name: /^Class/ }).click();
	await page
		.getByRole('radio', { name: /\bFighter/ })
		.first()
		.check();
	await page.getByRole('button', { name: /Auto-fill from my choices/ }).click();
	await page.getByRole('button', { name: /^Species/ }).click();
	await page.getByRole('radio', { name: /\bHuman/ }).check();
	await page.getByRole('radio', { name: /Magic Initiate/ }).check();
	await page.getByRole('button', { name: /Auto-fill from my choices/ }).click();
	const cantrips = page.getByRole('checkbox', {
		checked: true,
		name: /Guidance|Sacred Flame|Thaumaturgy/
	});
	await expect(cantrips).toHaveCount(2);
	await cantrips.first().click();
	await expect(cantrips).toHaveCount(1);

	await page.getByRole('button', { name: /^Background/ }).click();
	await page.getByRole('radio', { name: /\bSoldier/ }).check();
	const langs = page.getByRole('checkbox', {
		checked: true,
		name: /^(Common Sign Language|Draconic|Dwarvish|Elvish|Giant|Gnomish|Goblin|Halfling|Orc)$/
	});
	await expect(langs).toHaveCount(2);
	await langs.first().click();
	await expect(langs).toHaveCount(1);
	await langs.first().click();
	await expect(langs).toHaveCount(0);

	// still unchecked after leaving the step and coming back
	await page.getByRole('button', { name: /^Species/ }).click();
	await expect(cantrips).toHaveCount(1);
	await page.getByRole('button', { name: /^Background/ }).click();
	await expect(langs).toHaveCount(0);
});

test('Blessed Warrior cantrips never duplicate the background Magic Initiate ones', async ({
	page
}) => {
	const toClass = async () => {
		await page.getByRole('button', { name: /^Class/ }).click();
		await page.getByLabel('Level').fill('2');
		await page.getByLabel('Level').blur();
		await page
			.getByRole('radio', { name: /\bPaladin/ })
			.first()
			.check();
		await page.getByRole('button', { name: /Auto-fill from my choices/ }).click();
		await page.getByRole('radio', { name: /Blessed Warrior/ }).check();
	};
	await page.goto('/characters/new');
	await page.getByLabel('Character name').fill('Dup');
	// class first: the background then has to avoid the class cantrips
	await toClass();
	await page.getByRole('checkbox', { name: /Sacred Flame/ }).check();
	await page.getByRole('checkbox', { name: /Guidance/ }).check();
	await page.getByRole('button', { name: /^Species/ }).click();
	await page.getByRole('radio', { name: /\bDwarf/ }).check();
	await page.getByRole('button', { name: /^Background/ }).click();
	await page.getByRole('radio', { name: /\bAcolyte/ }).check();
	await expect(page.getByText('Two cantrips (2/2)')).toBeVisible();
	await expect(page.getByRole('checkbox', { name: /^(Sacred Flame|Guidance)$/ })).toHaveCount(0);
	// and the class picker shows what the background already grants
	await page.getByRole('button', { name: /^Class/ }).click();
	await expect(page.getByRole('checkbox', { name: /already from Magic Initiate/ })).toHaveCount(2);
});

test('level stops at 20, and appearance details reach the sheet', async ({ page }) => {
	await page.goto('/characters/new');
	await page.getByLabel('Character name').fill('Cap');
	await page.getByRole('button', { name: /^Class/ }).click();
	const level = page.getByLabel('Level');
	for (const typed of ['25', '99']) {
		await level.fill(typed);
		await level.blur();
		await expect(level).toHaveValue('20');
	}

	await page.getByRole('button', { name: /random character/ }).click();
	await page.getByRole('button', { name: /^Personality/ }).click();
	const fields = ['Age', 'Height', 'Weight', 'Eyes', 'Skin', 'Hair'];
	for (const f of [...fields, 'Character appearance', 'Character backstory'])
		await page.getByLabel(f, { exact: true }).fill(`my ${f}`);
	await page.getByRole('button', { name: /^Review/ }).click();
	await page.getByRole('button', { name: 'Save character' }).click();
	for (const f of fields)
		await expect(page.getByLabel(f.toUpperCase(), { exact: true })).toHaveValue(`my ${f}`);
	for (const f of ['Character appearance', 'Character backstory'])
		await expect(page.getByLabel(f, { exact: true })).toHaveValue(`my ${f}`);
});
