import type { Selection, Profile, WeaponProfile, UnitStats } from '../types/battlescribe';

export const parseWeaponProfile = (profile: Profile): WeaponProfile | null => {
  if (profile.typeName !== 'Melee Weapon' && profile.typeName !== 'Ranged Weapon') {
    return null;
  }

  const chars = profile.characteristics;
  return {
    name: profile.name,
    range: chars.find(c => c.name === 'Rng' || c.name === 'Range')?.$text || 
           (profile.typeName === 'Melee Weapon' ? 'Melee' : '-'),
    attacks: chars.find(c => c.name === 'Atk')?.$text || '0',
    hit: chars.find(c => c.name === 'Hit')?.$text || '0',
    wound: chars.find(c => c.name === 'Wnd')?.$text || '0',
    rend: chars.find(c => c.name === 'Rnd')?.$text || '0',
    damage: chars.find(c => c.name === 'Dmg')?.$text || '1',
    ability: chars.find(c => c.name === 'Ability')?.$text || undefined
  };
};

export const parseUnitStats = (profile: Profile): UnitStats | null => {
  if (profile.typeName !== 'Unit' && profile.typeName !== 'Manifestation') {
    return null;
  }

  const chars = profile.characteristics;
  return {
    move: chars.find(c => c.name === 'Move')?.$text || '-',
    health: chars.find(c => c.name === 'Health')?.$text || chars.find(c => c.name === 'Wounds')?.$text || '1',
    save: chars.find(c => c.name === 'Save')?.$text || '6+',
    control: chars.find(c => c.name === 'Control')?.$text || undefined,
    banishment: chars.find(c => c.name === 'Banishment')?.$text || undefined
  };
};

export const getUnitWeapons = (selection: Selection): WeaponProfile[] => {
  const weapons: WeaponProfile[] = [];
  const seenWeapons = new Set<string>();
  
  const collectWeapons = (sel: Selection) => {
    if (sel.profiles) {
      sel.profiles.forEach(profile => {
        const weapon = parseWeaponProfile(profile);
        if (weapon && !seenWeapons.has(weapon.name)) {
          weapons.push(weapon);
          seenWeapons.add(weapon.name);
        }
      });
    }

    if (sel.selections) {
      sel.selections.forEach(subSelection => {
        collectWeapons(subSelection);
      });
    }
  };

  collectWeapons(selection);
  return weapons;
};

export const getAllWeaponsFromUnits = (units: Selection[]): WeaponProfile[] => {
  const allWeapons: WeaponProfile[] = [];
  const seenWeapons = new Set<string>();
  
  units.forEach(unit => {
    const unitWeapons = getUnitWeapons(unit);
    unitWeapons.forEach(weapon => {
      if (!seenWeapons.has(weapon.name)) {
        allWeapons.push(weapon);
        seenWeapons.add(weapon.name);
      }
    });
  });
  
  return allWeapons;
};

export const getUnitStats = (selection: Selection): UnitStats | null => {
  if (selection.profiles) {
    for (const profile of selection.profiles) {
      const stats = parseUnitStats(profile);
      if (stats) return stats;
    }
  }

  if (selection.selections) {
    for (const subSelection of selection.selections) {
      const stats = getUnitStats(subSelection);
      if (stats) return stats;
    }
  }

  return null;
};

export const getAbilities = (selection: Selection): Profile[] => {
  const abilities: Profile[] = [];
  const excludedAbilities = ['Ward Save', 'Champion', 'Musician', 'Standard Bearer'];
  
  if (selection.profiles) {
    selection.profiles.forEach(profile => {
      if (profile.typeName.includes('Ability') && 
          profile.typeName !== 'Battle Tactic Card' &&
          !excludedAbilities.includes(profile.name)) {
        abilities.push(profile);
      }
    });
  }

  if (selection.selections) {
    selection.selections.forEach(subSelection => {
      abilities.push(...getAbilities(subSelection));
    });
  }

  return abilities;
};

export const getUnitKeywords = (selection: Selection): string[] => {
  const keywords: string[] = [];
  
  if (selection.categories) {
    selection.categories.forEach(category => {
      if (!category.primary) {
        // Only include keywords that are fully uppercase (ignoring numbers and special characters)
        const keywordName = category.name;
        const lettersOnly = keywordName.replace(/[^A-Za-z]/g, '');
        if (lettersOnly === lettersOnly.toUpperCase() && lettersOnly.length > 0) {
          keywords.push(keywordName);
        }
      }
    });
  }

  return keywords;
};

export const getAbilityKeywords = (profile: Profile): string[] => {
  const keywords: string[] = [];
  
  if (profile.characteristics) {
    const keywordChar = profile.characteristics.find(c => c.name === 'Keywords');
    if (keywordChar && keywordChar.$text) {
      // Split by comma and clean up whitespace
      keywords.push(...keywordChar.$text.split(',').map(k => k.trim()).filter(k => k.length > 0));
    }
  }

  return keywords;
};

export const getWardSave = (keywords: string[]): string | null => {
  const wardKeyword = keywords.find(keyword => keyword.match(/WARD\s*\(\d\+\)/i));
  if (wardKeyword) {
    const match = wardKeyword.match(/\((\d\+)\)/);
    return match ? match[1] : null;
  }
  return null;
};

export const getBattleTacticCards = (rosterData: any): Profile[] => {
  const battleTactics: Profile[] = [];
  
  const findBattleTactics = (obj: any) => {
    if (obj?.profiles) {
      obj.profiles.forEach((profile: Profile) => {
        if (profile.typeName === 'Battle Tactic Card') {
          battleTactics.push(profile);
        }
      });
    }

    if (obj?.selections) {
      obj.selections.forEach((selection: any) => {
        findBattleTactics(selection);
      });
    }

    if (obj?.forces) {
      obj.forces.forEach((force: any) => {
        findBattleTactics(force);
      });
    }
  };

  // Start from roster root
  findBattleTactics(rosterData.roster);
  return battleTactics;
};

export const getManifestationSummoningAbility = (rosterData: any, manifestationName: string): Profile[] => {
  const summoningAbilities: Profile[] = [];
  
  const findSummoningAbilities = (obj: any) => {
    if (obj?.profiles) {
      obj.profiles.forEach((profile: Profile) => {
        if ((profile.typeName === 'Ability (Spell)' || profile.typeName === 'Ability (Prayer)') &&
            profile.name.toLowerCase().includes(`summon ${manifestationName.toLowerCase()}`)) {
          summoningAbilities.push(profile);
        }
      });
    }

    if (obj?.selections) {
      obj.selections.forEach((selection: any) => {
        findSummoningAbilities(selection);
      });
    }

    if (obj?.forces) {
      obj.forces.forEach((force: any) => {
        findSummoningAbilities(force);
      });
    }
  };

  // Start from roster root
  findSummoningAbilities(rosterData.roster);
  return summoningAbilities;
};