import React from 'react';
import type { Selection, WeaponProfile, Profile } from '../types/battlescribe';
import { getUnitWeapons, getUnitStats, getAbilities, getUnitKeywords } from '../utils/dataParser';
import './UnitCard.css';

interface UnitCardProps {
  unit: Selection;
}

const UnitCard: React.FC<UnitCardProps> = ({ unit }) => {
  const stats = getUnitStats(unit);
  const weapons = getUnitWeapons(unit);
  const abilities = getAbilities(unit);
  const keywords = getUnitKeywords(unit);

  if (!stats && unit.type === 'upgrade') {
    return null; // Skip upgrade entries that don't represent units
  }

  const renderWeapon = (weapon: WeaponProfile) => (
    <div key={weapon.name} className="weapon">
      <div className="weapon-name">{weapon.name}</div>
      <div className="weapon-stats">
        <span>A:{weapon.attacks}</span>
        <span>H:{weapon.hit}</span>
        <span>W:{weapon.wound}</span>
        <span>R:{weapon.rend}</span>
        <span>D:{weapon.damage}</span>
      </div>
      {weapon.ability && <div className="weapon-ability">{weapon.ability}</div>}
    </div>
  );

  const renderAbility = (ability: Profile) => {
    const timing = ability.characteristics.find(c => c.name === 'Timing');
    const effect = ability.characteristics.find(c => c.name === 'Effect');
    const declare = ability.characteristics.find(c => c.name === 'Declare');
    
    return (
      <div key={ability.id} className="ability">
        <div className="ability-name">{ability.name}</div>
        {timing && <div className="ability-timing">{timing.$text}</div>}
        {declare && <div className="ability-declare">Declare: {declare.$text}</div>}
        {effect && <div className="ability-effect">Effect: {effect.$text}</div>}
      </div>
    );
  };

  return (
    <div className="unit-card">
      <div className="unit-header">
        <h3 className="unit-name">{unit.name}</h3>
        {unit.number > 1 && <span className="unit-count">x{unit.number}</span>}
      </div>

      {stats && (
        <div className="unit-stats">
          <div className="stat">
            <span className="stat-label">Move</span>
            <span className="stat-value">{stats.move}</span>
          </div>
          <div className="stat">
            <span className="stat-label">Health</span>
            <span className="stat-value">{stats.health}</span>
          </div>
          <div className="stat">
            <span className="stat-label">Save</span>
            <span className="stat-value">{stats.save}</span>
          </div>
          {stats.banishment && (
            <div className="stat">
              <span className="stat-label">Banishment</span>
              <span className="stat-value">{stats.banishment}</span>
            </div>
          )}
        </div>
      )}

      {weapons.length > 0 && (
        <div className="weapons-section">
          <h4>Weapons</h4>
          {weapons.map(renderWeapon)}
        </div>
      )}

      {abilities.length > 0 && (
        <div className="abilities-section">
          <h4>Abilities</h4>
          {abilities.map(renderAbility)}
        </div>
      )}

      {keywords.length > 0 && (
        <div className="keywords">
          <span className="keywords-label">Keywords:</span>
          <span className="keywords-list">{keywords.join(', ')}</span>
        </div>
      )}
    </div>
  );
};

export default UnitCard;