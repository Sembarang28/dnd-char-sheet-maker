import { LocalRepository, loadSettings, saveSettings, newCharacter, migrate } from './storage';
import type { Character, Settings } from './types';

class AppStore {
	repo = new LocalRepository();
	characters = $state<Character[]>([]);
	settings = $state<Settings>({ activeSources: ['phb2024', 'xge', 'tce'], theme: 'dark', v: 2 });
	ready = $state(false);

	init() {
		if (this.ready || typeof localStorage === 'undefined') return;
		this.characters = this.repo.list();
		this.settings = loadSettings();
		if (!this.settings.activeSources.includes('tce') && !this.settings.v) {
			this.updateSettings({ activeSources: [...this.settings.activeSources, 'tce'], v: 2 });
		}
		this.applyTheme();
		this.ready = true;
	}
	refresh() {
		this.characters = this.repo.list();
	}
	save(c: Character) {
		const next = { ...c, updatedAt: new Date().toISOString() };
		this.repo.save(next);
		this.refresh();
	}
	remove(id: string) {
		this.repo.remove(id);
		this.refresh();
	}
	duplicate(id: string) {
		const src = this.repo.get(id);
		if (!src) return;
		const now = new Date().toISOString();
		const copy = {
			...structuredClone($state.snapshot(src)),
			id: crypto.randomUUID(),
			name: `${src.name} (salinan)`,
			createdAt: now
		};
		this.save(migrate(copy));
	}
	importAll(list: Character[]) {
		for (const c of list) this.repo.save(c);
		this.refresh();
	}
	updateSettings(patch: Partial<Settings>) {
		this.settings = { ...this.settings, ...patch };
		saveSettings(this.settings);
		this.applyTheme();
	}
	applyTheme() {
		document.documentElement.classList.toggle('dark', this.settings.theme === 'dark');
	}
	/** A fresh character that starts with the rule sources selected in Settings. */
	blank() {
		const c = newCharacter();
		if (this.settings.activeSources.length) c.sourceIds = [...this.settings.activeSources];
		return c;
	}
}

export const store = new AppStore();
