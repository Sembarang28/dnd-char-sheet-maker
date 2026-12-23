import { expect, test, type Page } from '@playwright/test';

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** Creates a level-20 character through the wizard (class first, then species/background + Auto-fill). */
async function makeLevel20(page: Page, cls: string, species: string, background: string) {
	await page.goto('/characters/new');
	await page.getByLabel('Character name').fill(`${cap(cls)} ${cap(species)}`);
	await page.getByRole('button', { name: /^Class/ }).click();
	await page.getByLabel('Level').fill('20');
	await page.getByLabel('Level').blur();
	await page
		.getByRole('radio', { name: new RegExp('\\b' + cap(cls)) })
		.first()
		.check();
	await page.getByRole('button', { name: /Auto-fill from my choices/ }).click();
	await page.getByRole('button', { name: /^Species/ }).click();
	await page.getByRole('radio', { name: new RegExp('\\b' + cap(species)) }).check();
	await page.getByRole('button', { name: /Auto-fill from my choices/ }).click();
	await page.getByRole('button', { name: /^Background/ }).click();
	await page.getByRole('radio', { name: new RegExp('\\b' + cap(background)) }).check();
	await page.getByRole('button', { name: /Auto-fill from my choices/ }).click();
	await page.getByRole('button', { name: /^Review/ }).click();
	await page.getByRole('button', { name: 'Save character' }).click();
	await page.waitForURL(/characters\/[^/]+$/);
}

test('level-20 Fighter sheet: features never clip, proficiencies filled, overflow on page 2', async ({
	page
}) => {
	await makeLevel20(page, 'fighter', 'human', 'soldier');
	const feats = page.getByRole('region', { name: 'Features and traits', exact: true });
	await expect(feats).toContainText('Action Surge');
	// late features overflow to page 2 instead of being cut off
	await expect(page.getByLabel('Character sheet page 2')).toContainText('Indomitable');
	// nothing hidden by a fixed height
	const clipped = await feats.evaluate((el) => el.scrollHeight > el.clientHeight + 1);
	expect(clipped).toBe(false);
	const prof = page.getByLabel('Other proficiencies and languages');
	await expect(prof).toContainText('Armor:');
	await expect(prof).toContainText('Common');
	await expect(prof).not.toContainText('see the book');
	await expect(page.getByLabel('Character sheet page 2')).toBeVisible();
});

test('level-20 Warlock sheet: pact slots and spell sources on page 3', async ({ page }) => {
	await makeLevel20(page, 'warlock', 'tiefling', 'sage');
	const p3 = page.getByLabel('Character sheet page 3: spellcasting');
	await expect(p3).toContainText('Pact Magic');
	await expect(p3.getByLabel('Spell level 5')).toBeVisible();
	// Warlock has 4 pact slots at level 5 at level 20
	await expect(p3.getByLabel('Spell level 5').getByRole('button')).toHaveCount(4);
	await expect(page.getByLabel('Other proficiencies and languages')).not.toContainText(
		'see the book'
	);
});
