import raw from './db/reference.json';

export interface RefAction { id: string; name: string; sourceId: string; time: string; category: string; desc: string }
export interface RefCondition { id: string; name: string; sourceId: string; type: string; effects: string[]; desc: string }
export interface RefGlossary { id: string; name: string; sourceId: string; desc: string }
export interface RefMagicItem { id: string; name: string; sourceId: string; type: string | null; rarity: string | null; attunement: string | null; tags: string[]; desc: string }
export interface RefDowntime { id: string; name: string; sourceId: string; cost: string | null; time: string | null; desc: string }

const r = raw as unknown as {
	actions: RefAction[];
	conditions: RefCondition[];
	glossary: RefGlossary[];
	magicItems: RefMagicItem[];
	downtime: RefDowntime[];
};
export const ACTIONS = r.actions;
export const CONDITIONS = r.conditions;
export const GLOSSARY = r.glossary;
export const MAGIC_ITEMS = r.magicItems;
export const DOWNTIME = r.downtime;
