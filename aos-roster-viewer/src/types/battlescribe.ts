export interface Characteristic {
  name: string;
  typeId: string;
  $text?: string;
}

export interface Attribute {
  name: string;
  typeId: string;
  $text: string;
}

export interface Profile {
  id: string;
  name: string;
  hidden: boolean;
  typeId: string;
  typeName: string;
  from: string;
  characteristics: Characteristic[];
  attributes?: Attribute[];
}

export interface Category {
  id: string;
  entryId: string;
  name: string;
  primary: boolean;
}

export interface Selection {
  id: string;
  name: string;
  entryId: string;
  entryGroupId?: string;
  number: number;
  type: string;
  from: string;
  group?: string;
  profiles?: Profile[];
  selections?: Selection[];
  categories?: Category[];
}

export interface Force {
  selections: Selection[];
  forces?: Force[];
  id?: string;
  name?: string;
  catalogueId?: string;
  catalogueName?: string;
  catalogueRevision?: number;
  entryId?: string;
  categories?: Category[];
  costs?: Cost[];
}

export interface Cost {
  name: string;
  typeId: string;
  value: number;
}

export interface Roster {
  id: string;
  name: string;
  battleScribeVersion: string;
  gameSystemId: string;
  gameSystemName: string;
  gameSystemRevision: number;
  xmlns: string;
  generatedBy: string;
  costs: Cost[];
  costLimits: Cost[];
  forces: Force[];
}

export interface BattleScribeData {
  roster: Roster;
}

export interface WeaponProfile {
  name: string;
  range: string;
  attacks: string;
  hit: string;
  wound: string;
  rend: string;
  damage: string;
  ability?: string;
}

export interface UnitStats {
  move: string;
  health: string;
  save: string;
  control?: string;
  banishment?: string;
}