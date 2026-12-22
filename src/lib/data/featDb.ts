import raw from './db/feats.json';

export interface FeatRow {
	id: string;
	name: string;
	sourceId: string;
	category: string;
	prerequisite: string | null;
	abilityIncrease: string | null;
	repeatable: boolean;
	desc: string;
	benefits: string[];
}

export const FEATS: FeatRow[] = (raw as { feats: FeatRow[] }).feats;
