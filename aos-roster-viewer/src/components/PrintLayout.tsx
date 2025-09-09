import React, { useEffect, useRef, useState } from 'react';
import type { BattleScribeData, Selection } from '../types/battlescribe';
import { getUnitStats, getAbilities, getUnitKeywords, getUnitWeapons, getWardSave, getBattleTacticCards, getManifestationSummoningAbility, getAbilityKeywords } from '../utils/dataParser';
import { formatText } from '../utils/textFormatter';

interface PrintLayoutProps {
  rosterData: BattleScribeData;
  units: Selection[];
  battleTraits: Selection[];
  spellsAndPrayers: Selection[];
}

const PrintLayout: React.FC<PrintLayoutProps> = ({ 
  rosterData, 
  units, 
  battleTraits, 
  spellsAndPrayers 
}) => {
  const roster = rosterData.roster;
  const totalPoints = roster.costs.find(cost => cost.name === 'pts')?.value || 0;

  // Helper function to get ability emoji based on type and name
  const getAbilityEmoji = (ability: any): string => {
    const typeName = ability.typeName?.toLowerCase() || '';
    const abilityName = ability.name?.toLowerCase() || '';
    
    if (abilityName.includes('battle damaged')) {
      return '💀';
    } else if (typeName.includes('spell') || abilityName.includes('spell')) {
      return '⚡️';
    } else if (typeName.includes('prayer') || abilityName.includes('prayer')) {
      return '♰';
    } else if (abilityName.includes('rampage')) {
      return '💪';
    } else {
      return '😻';
    }
  };

  // Helper hook for dynamic scaling
  const useDynamicScaling = () => {
    const pageRef = useRef<HTMLDivElement>(null);
    const [scalingLevel, setScalingLevel] = useState(0);
    
    useEffect(() => {
      const tryNextScalingLevel = () => {
        if (pageRef.current) {
          const maxHeight = 450;
          const actualHeight = pageRef.current.scrollHeight;
          
          if (actualHeight > maxHeight && scalingLevel < 3) {
            setScalingLevel(prev => prev + 1);
            setTimeout(tryNextScalingLevel, 100);
          }
        }
      };
      
      setTimeout(tryNextScalingLevel, 200);
    }, [scalingLevel]);
    
    const getScalingClass = () => {
      switch(scalingLevel) {
        case 1: return 'page-scale-padding';
        case 2: return 'page-scale-font';  
        case 3: return 'page-scale-minimal';
        default: return '';
      }
    };
    
    return { pageRef, scalingLevel, getScalingClass };
  };

  const renderUnitPage = (unit: Selection) => {
    const stats = getUnitStats(unit);
    const weapons = getUnitWeapons(unit);
    const abilities = getAbilities(unit);
    const keywords = getUnitKeywords(unit);
    
    // Check if this is a manifestation and get its summoning ability
    const isManifestiation = stats && unit.profiles?.some(p => p.typeName === 'Manifestation');
    const summoningAbilities = isManifestiation ? getManifestationSummoningAbility(rosterData, unit.name) : [];
    
    // Combine all abilities for balancing
    const allAbilities = [...summoningAbilities, ...abilities];
    
    // State for column balancing and dynamic sizing
    const [leftAbilities, setLeftAbilities] = useState<typeof allAbilities>([]);
    const [rightAbilities, setRightAbilities] = useState<typeof allAbilities>(allAbilities);
    const [isBalanced, setIsBalanced] = useState(false);
    const [scalingLevel, setScalingLevel] = useState(0); // 0=normal, 1=reduced padding, 2=smaller font, 3=smallest
    
    // Refs for measuring
    const measureContainerRef = useRef<HTMLDivElement>(null);
    const leftColumnRef = useRef<HTMLDivElement>(null);
    const pageRef = useRef<HTMLDivElement>(null);
    const abilityRefs = useRef<(HTMLDivElement | null)[]>([]);
    
    // Measure abilities and balance columns
    useEffect(() => {
      if (!measureContainerRef.current || allAbilities.length === 0 || isBalanced) return;
      
      const balanceColumns = () => {
        // Get base height of left column (stats + weapons)
        const leftColumnBase = leftColumnRef.current;
        if (!leftColumnBase) return;
        
        const statsHeight = leftColumnBase.querySelector('.print-unit-stats')?.clientHeight || 0;
        const weaponsHeight = leftColumnBase.querySelector('.print-weapons-compact')?.clientHeight || 0;
        const baseHeight = statsHeight + weaponsHeight;
        
        // Measure all abilities
        const abilityHeights = abilityRefs.current.map((ref, index) => ({
          index,
          height: ref?.clientHeight || 0,
          ability: allAbilities[index]
        })).filter(item => item.height > 0);
        
        
        // Optimal bin packing - rearrange abilities to minimize maximum column height
        const maxLeftHeight = 380;
        const availableLeftSpace = maxLeftHeight - baseHeight;
        
        // Sort abilities by height (largest first for better packing)
        const sortedAbilities = abilityHeights
          .map(item => ({ ...item, ability: item.ability }))
          .sort((a, b) => b.height - a.height);
        
        let bestLeftAbilities: typeof allAbilities = [];
        let bestRightAbilities: typeof allAbilities = [];
        let bestMaxHeight = Infinity;
        
        // Try different combinations using a greedy approach with backtracking
        const findOptimalDistribution = (abilities: typeof sortedAbilities, leftItems: typeof sortedAbilities, rightItems: typeof sortedAbilities, leftHeight: number, rightHeight: number, index: number) => {
          if (index >= abilities.length) {
            // Check if this distribution is better
            const totalLeftHeight = baseHeight + leftHeight;
            const totalRightHeight = rightHeight;
            const maxHeight = Math.max(totalLeftHeight, totalRightHeight);
            
            if (maxHeight < bestMaxHeight) {
              bestMaxHeight = maxHeight;
              bestLeftAbilities = leftItems.map(item => item.ability);
              bestRightAbilities = rightItems.map(item => item.ability);
            }
            return;
          }
          
          const currentAbility = abilities[index];
          
          // Try putting in left column (if it fits)
          if (leftHeight + currentAbility.height <= availableLeftSpace) {
            findOptimalDistribution(
              abilities,
              [...leftItems, currentAbility],
              rightItems,
              leftHeight + currentAbility.height,
              rightHeight,
              index + 1
            );
          }
          
          // Try putting in right column
          findOptimalDistribution(
            abilities,
            leftItems,
            [...rightItems, currentAbility],
            leftHeight,
            rightHeight + currentAbility.height,
            index + 1
          );
        };
        
        // For performance, if we have too many abilities, use a simpler greedy approach
        if (sortedAbilities.length > 8) {
          // Greedy approach: try to balance by putting each ability in the column with less height
          let leftHeight = 0;
          let rightHeight = 0;
          const leftItems: typeof sortedAbilities = [];
          const rightItems: typeof sortedAbilities = [];
          
          sortedAbilities.forEach(ability => {
            const totalLeft = baseHeight + leftHeight + ability.height;
            const totalRight = rightHeight + ability.height;
            
            // Put in left if it fits and results in better balance
            if (totalLeft <= maxLeftHeight && totalLeft <= totalRight + ability.height) {
              leftItems.push(ability);
              leftHeight += ability.height;
            } else {
              rightItems.push(ability);
              rightHeight += ability.height;
            }
          });
          
          bestLeftAbilities = leftItems.map(item => item.ability);
          bestRightAbilities = rightItems.map(item => item.ability);
        } else {
          // Use full optimization for smaller sets
          findOptimalDistribution(sortedAbilities, [], [], 0, 0, 0);
        }
        
        const leftAbilitiesOptimal = bestLeftAbilities;
        const rightAbilitiesOptimal = bestRightAbilities;
        
        // Apply the balanced distribution
        setLeftAbilities(leftAbilitiesOptimal);
        setRightAbilities(rightAbilitiesOptimal);
        setIsBalanced(true);
        
        // Check for overflow and apply dynamic scaling
        setTimeout(() => {
          const tryNextScalingLevel = () => {
            if (pageRef.current) {
              const maxHeight = 450;
              const actualHeight = pageRef.current.scrollHeight;
              
              if (actualHeight > maxHeight && scalingLevel < 3) {
                setScalingLevel(prev => prev + 1);
                // Recheck after DOM updates
                setTimeout(tryNextScalingLevel, 100);
              }
            }
          };
          
          tryNextScalingLevel();
        }, 50);
      };
      
      // Wait for DOM to be ready, then balance
      const timer = setTimeout(balanceColumns, 100);
      return () => clearTimeout(timer);
    }, [allAbilities, isBalanced]);

    // Render ability component
    const renderAbility = (ability: any, key: string, ref?: React.Ref<HTMLDivElement>) => {
      const timing = ability.characteristics.find((c: any) => c.name === 'Timing');
      const effect = ability.characteristics.find((c: any) => c.name === 'Effect');
      const declare = ability.characteristics.find((c: any) => c.name === 'Declare');
      const castingValue = ability.characteristics.find((c: any) => c.name === 'Casting Value');
      const chantingValue = ability.characteristics.find((c: any) => c.name === 'Chanting Value');
      const abilityKeywords = getAbilityKeywords(ability);
      const emoji = getAbilityEmoji(ability);
      
      return (
        <div key={key} ref={ref} className="print-ability">
          <div className="print-ability-name">
            <span style={{ marginRight: '4px' }}>{emoji}</span>
            {formatText(ability.name)}
          </div>
          {castingValue && <div className="print-ability-text"><strong>Casting:</strong> {formatText(castingValue.$text || '')}</div>}
          {chantingValue && <div className="print-ability-text"><strong>Chanting:</strong> {formatText(chantingValue.$text || '')}</div>}
          {timing && <div className="print-ability-text"><strong>Timing:</strong> {formatText(timing.$text || '')}</div>}
          {declare && <div className="print-ability-text"><strong>Declare:</strong> {formatText(declare.$text || '')}</div>}
          {effect && <div className="print-ability-text"><strong>Effect:</strong> {formatText(effect.$text || '')}</div>}
          {abilityKeywords.length > 0 && (
            <div className="print-ability-text"><strong>Keywords:</strong> {formatText(abilityKeywords.join(', '))}</div>
          )}
        </div>
      );
    };

    // Get scaling CSS class based on level
    const getScalingClass = () => {
      switch(scalingLevel) {
        case 1: return 'page-scale-padding';
        case 2: return 'page-scale-font';
        case 3: return 'page-scale-minimal';
        default: return '';
      }
    };

    return (
      <div key={`unit-${unit.id}`} ref={pageRef} className={`print-page ${getScalingClass()}`}>
        <div className="print-page-header">
          <h1 className="print-page-title">
            {unit.name} {unit.number > 1 && `(x${unit.number})`}
          </h1>
        </div>

        {/* Hidden measurement container - render all abilities to measure them */}
        {!isBalanced && (
          <div ref={measureContainerRef} style={{ position: 'absolute', left: '-9999px', top: 0, width: '400px' }}>
            {allAbilities.map((ability, index) => 
              renderAbility(ability, `measure-${index}`, (el: HTMLDivElement | null) => { abilityRefs.current[index] = el; })
            )}
          </div>
        )}

        <div className="unit-content">
          <div className="print-content-columns">
            <div className="print-column-left" ref={leftColumnRef}>
              {stats && (
                <div className="print-unit-stats">
                  <div className="print-stat-block">
                    <div className="print-stat-label">Move</div>
                    <div className="print-stat-value">{stats.move}</div>
                  </div>
                  <div className="print-stat-block">
                    <div className="print-stat-label">Health</div>
                    <div className="print-stat-value">{stats.health}</div>
                  </div>
                  <div className="print-stat-block">
                    <div className="print-stat-label">Save</div>
                    <div className="print-stat-value">
                      {(() => {
                        const wardSave = getWardSave(keywords);
                        return wardSave ? `${stats.save}/${wardSave}` : stats.save;
                      })()}
                    </div>
                  </div>
                  {stats.control && (
                    <div className="print-stat-block">
                      <div className="print-stat-label">Control</div>
                      <div className="print-stat-value">{stats.control}</div>
                    </div>
                  )}
                  {stats.banishment && (
                    <div className="print-stat-block">
                      <div className="print-stat-label">Banishment</div>
                      <div className="print-stat-value">{stats.banishment}</div>
                    </div>
                  )}
                </div>
              )}
              {weapons.length > 0 && (
                <div className="print-weapons-compact">
                  <h3>Weapons</h3>
                  <table className="weapons-table">
                    <thead>
                      <tr>
                        <th>Name</th>
                        <th>Rng</th>
                        <th>A</th>
                        <th>H</th>
                        <th>W</th>
                        <th>R</th>
                        <th>D</th>
                      </tr>
                    </thead>
                    <tbody>
                      {weapons.map((weapon, index) => (
                        <React.Fragment key={index}>
                          <tr>
                            <td className="weapon-name">{formatText(weapon.name)}</td>
                            <td>{weapon.range}</td>
                            <td>{weapon.attacks}</td>
                            <td>{weapon.hit}</td>
                            <td>{weapon.wound}</td>
                            <td>{weapon.rend}</td>
                            <td>{weapon.damage}</td>
                          </tr>
                          {weapon.ability && weapon.ability.trim() && weapon.ability !== '-' && (
                            <tr>
                              <td colSpan={7} className="weapon-ability">
                                {formatText(weapon.ability)}
                              </td>
                            </tr>
                          )}
                        </React.Fragment>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {/* Left column abilities */}
              {leftAbilities.map((ability, index) => 
                renderAbility(ability, `left-${index}`)
              )}
            </div>

            <div className="print-column-right">
              {/* Right column abilities */}
              {rightAbilities.map((ability, index) => 
                renderAbility(ability, `right-${index}`)
              )}
            </div>
          </div>
        </div>

        {keywords.length > 0 && (
          <div className="print-keywords">
            <strong>Keywords:</strong> {keywords.join(', ')}
          </div>
        )}
      </div>
    );
  };


  const renderArmyRulesPage = () => {
    // Collect individual abilities with their trait names
    const allTraitAbilities: any[] = [];
    battleTraits.forEach((trait, traitIndex) => {
      const abilities = getAbilities(trait);
      abilities.forEach((ability, abilityIndex) => {
        allTraitAbilities.push({
          ...ability,
          traitName: trait.name,
          key: `trait-${traitIndex}-ability-${abilityIndex}`
        });
      });
    });

    // State for column balancing and dynamic sizing
    const [leftAbilities, setLeftAbilities] = useState<typeof allTraitAbilities>([]);
    const [rightAbilities, setRightAbilities] = useState<typeof allTraitAbilities>(allTraitAbilities);
    const [isBalanced, setIsBalanced] = useState(false);
    const [scalingLevel, setScalingLevel] = useState(0);
    
    // Refs for measuring
    const measureContainerRef = useRef<HTMLDivElement>(null);
    const pageRef = useRef<HTMLDivElement>(null);
    const abilityRefs = useRef<(HTMLDivElement | null)[]>([]);
    
    // Measure abilities and balance columns
    useEffect(() => {
      if (!measureContainerRef.current || allTraitAbilities.length === 0 || isBalanced) return;
      
      const balanceColumns = () => {
        // Measure all abilities
        const abilityHeights = abilityRefs.current.map((ref, index) => ({
          index,
          height: ref?.clientHeight || 0,
          ability: allTraitAbilities[index]
        })).filter(item => item.height > 0);
        
        // Optimal bin packing - arrange abilities to minimize maximum column height
        const maxColumnHeight = 380;
        
        // Sort abilities by height (largest first for better packing)
        const sortedAbilities = abilityHeights
          .map(item => ({ ...item, ability: item.ability }))
          .sort((a, b) => b.height - a.height);
        
        let bestLeftAbilities: typeof allTraitAbilities = [];
        let bestRightAbilities: typeof allTraitAbilities = [];
        
        // For performance, use greedy approach for army rules
        let leftHeight = 0;
        let rightHeight = 0;
        const leftItems: typeof sortedAbilities = [];
        const rightItems: typeof sortedAbilities = [];
        
        sortedAbilities.forEach(item => {
          const totalLeft = leftHeight + item.height;
          const totalRight = rightHeight + item.height;
          
          // Put in column with less height, or left if equal
          if (totalLeft <= maxColumnHeight && (totalLeft <= totalRight || rightHeight > leftHeight)) {
            leftItems.push(item);
            leftHeight += item.height;
          } else {
            rightItems.push(item);
            rightHeight += item.height;
          }
        });
        
        bestLeftAbilities = leftItems.map(item => item.ability);
        bestRightAbilities = rightItems.map(item => item.ability);
        
        // Apply the balanced distribution
        setLeftAbilities(bestLeftAbilities);
        setRightAbilities(bestRightAbilities);
        setIsBalanced(true);
        
        // Check for overflow and apply dynamic scaling
        setTimeout(() => {
          const tryNextScalingLevel = () => {
            if (pageRef.current) {
              const maxHeight = 450;
              const actualHeight = pageRef.current.scrollHeight;
              
              if (actualHeight > maxHeight && scalingLevel < 3) {
                setScalingLevel(prev => prev + 1);
                setTimeout(tryNextScalingLevel, 100);
              }
            }
          };
          
          tryNextScalingLevel();
        }, 50);
      };
      
      const timer = setTimeout(balanceColumns, 100);
      return () => clearTimeout(timer);
    }, [allTraitAbilities, isBalanced]);

    // Render ability component
    const renderTraitAbility = (ability: any, key: string, ref?: React.Ref<HTMLDivElement>) => {
      const timing = ability.characteristics.find((c: any) => c.name === 'Timing');
      const effect = ability.characteristics.find((c: any) => c.name === 'Effect');
      const declare = ability.characteristics.find((c: any) => c.name === 'Declare');
      const castingValue = ability.characteristics.find((c: any) => c.name === 'Casting Value');
      const chantingValue = ability.characteristics.find((c: any) => c.name === 'Chanting Value');
      const abilityKeywords = getAbilityKeywords(ability);
      const emoji = getAbilityEmoji(ability);
      
      return (
        <div key={key} ref={ref} className="print-ability">
          <div className="print-ability-name">
            <span style={{ marginRight: '4px' }}>{emoji}</span>
            {formatText(ability.name)}
            <span style={{ fontSize: '0.5rem', fontWeight: 'normal', color: '#6c757d', marginLeft: '4px' }}>
              ({formatText(ability.traitName)})
            </span>
          </div>
          {castingValue && <div className="print-ability-text"><strong>Casting:</strong> {formatText(castingValue.$text || '')}</div>}
          {chantingValue && <div className="print-ability-text"><strong>Chanting:</strong> {formatText(chantingValue.$text || '')}</div>}
          {timing && <div className="print-ability-text"><strong>Timing:</strong> {formatText(timing.$text || '')}</div>}
          {declare && <div className="print-ability-text"><strong>Declare:</strong> {formatText(declare.$text || '')}</div>}
          {effect && <div className="print-ability-text"><strong>Effect:</strong> {formatText(effect.$text || '')}</div>}
          {abilityKeywords.length > 0 && (
            <div className="print-ability-text"><strong>Keywords:</strong> {formatText(abilityKeywords.join(', '))}</div>
          )}
        </div>
      );
    };

    // Get scaling CSS class based on level
    const getScalingClass = () => {
      switch(scalingLevel) {
        case 1: return 'page-scale-padding';
        case 2: return 'page-scale-font';
        case 3: return 'page-scale-minimal';
        default: return '';
      }
    };
    
    return (
      <div ref={pageRef} className={`print-page ${getScalingClass()}`}>
        <div className="print-page-header">
          <h1 className="print-page-title">Army Rules - {roster.name} ({totalPoints} pts)</h1>
        </div>

        {/* Hidden measurement container - render all abilities to measure them */}
        {!isBalanced && (
          <div ref={measureContainerRef} style={{ position: 'absolute', left: '-9999px', top: 0, width: '400px' }}>
            {allTraitAbilities.map((ability, index) => 
              renderTraitAbility(ability, `measure-${index}`, (el: HTMLDivElement | null) => { abilityRefs.current[index] = el; })
            )}
          </div>
        )}

        <div className="print-content-columns">
          <div className="print-column-left">
            {/* Left column abilities */}
            {leftAbilities.map((ability, index) => 
              renderTraitAbility(ability, `left-${index}`)
            )}
          </div>

          <div className="print-column-right">
            {/* Right column abilities */}
            {rightAbilities.map((ability, index) => 
              renderTraitAbility(ability, `right-${index}`)
            )}
          </div>
        </div>
      </div>
    );
  };

  const renderLorePage = (lore: Selection) => {
    const { pageRef, getScalingClass } = useDynamicScaling();
    
    return (
      <div key={`lore-${lore.id}`} ref={pageRef} className={`print-page ${getScalingClass()}`}>
        <div className="print-page-header">
          <h1 className="print-page-title">{formatText(lore.name)}</h1>
        </div>
        
        <div className="print-content-columns">
          {(() => {
            const abilities = getAbilities(lore);
            return abilities.map((ability, abilityIndex) => {
              const timing = ability.characteristics.find(c => c.name === 'Timing');
              const effect = ability.characteristics.find(c => c.name === 'Effect');
              const declare = ability.characteristics.find(c => c.name === 'Declare');
              const castingValue = ability.characteristics.find(c => c.name === 'Casting Value');
              const chantingValue = ability.characteristics.find(c => c.name === 'Chanting Value');
              
              const abilityKeywords = getAbilityKeywords(ability);
              
              const emoji = getAbilityEmoji(ability);
              
              return (
                <div key={abilityIndex} className="print-ability">
                  <div className="print-ability-name">
                    <span style={{ marginRight: '4px' }}>{emoji}</span>
                    {formatText(ability.name)}
                  </div>
                  {castingValue && <div className="print-ability-text"><strong>Casting:</strong> {formatText(castingValue.$text || '')}</div>}
                  {chantingValue && <div className="print-ability-text"><strong>Chanting:</strong> {formatText(chantingValue.$text || '')}</div>}
                  {timing && <div className="print-ability-text"><strong>Timing:</strong> {formatText(timing.$text || '')}</div>}
                  {declare && <div className="print-ability-text"><strong>Declare:</strong> {formatText(declare.$text || '')}</div>}
                  {effect && <div className="print-ability-text"><strong>Effect:</strong> {formatText(effect.$text || '')}</div>}
                  {abilityKeywords.length > 0 && (
                    <div className="print-ability-text"><strong>Keywords:</strong> {formatText(abilityKeywords.join(', '))}</div>
                  )}
                </div>
              );
            });
          })()}
        </div>
      </div>
    );
  };

  const getArtifactsAndTraits = () => {
    const artifacts: Selection[] = [];
    
    // Look for artifacts and heroic traits in unit selections
    units.forEach(unit => {
      if (unit.selections) {
        unit.selections.forEach(selection => {
          if (selection.name.includes('Artifact') || 
              selection.name.includes('Heroic Trait') ||
              selection.name.includes('Command Trait') ||
              selection.type === 'upgrade' && selection.profiles?.some(p => 
                p.typeName === 'Ability' && (p.name.includes('Artifact') || p.name.includes('Trait'))
              )) {
            artifacts.push(selection);
          }
        });
      }
    });
    
    return artifacts;
  };

  const getAllBattleTacticCards = () => {
    const allBattleTactics: { [key: string]: any } = {};
    
    // Get battle tactic cards from the entire roster
    const battleTactics = getBattleTacticCards(rosterData);
    
    battleTactics.forEach(tactic => {
      // Group by card name, get the three options (Affray, Strike, Domination)
      if (!allBattleTactics[tactic.name]) {
        allBattleTactics[tactic.name] = {
          name: tactic.name,
          affray: null,
          strike: null,
          domination: null
        };
      }
      
      // Extract the three battle tactic options
      if (tactic.characteristics) {
        tactic.characteristics.forEach(char => {
          if (char.name === 'Affray') {
            allBattleTactics[tactic.name].affray = char.$text;
          } else if (char.name === 'Strike') {
            allBattleTactics[tactic.name].strike = char.$text;
          } else if (char.name === 'Domination') {
            allBattleTactics[tactic.name].domination = char.$text;
          }
        });
      }
    });
    
    return Object.values(allBattleTactics);
  };

  const renderBattleTacticsPage = () => {
    const battleTactics = getAllBattleTacticCards();
    const { pageRef, getScalingClass } = useDynamicScaling();
    
    if (battleTactics.length === 0) return null;
    
    return (
      <div ref={pageRef} className={`print-page ${getScalingClass()}`}>
        <div className="print-page-header">
          <h1 className="print-page-title">Battle Tactic Cards</h1>
        </div>
        
        <div className="print-content-columns">
          {battleTactics.map((tactic: any, index) => (
            <div key={index}>
              <h3>{formatText(tactic.name)}</h3>
              
              {tactic.affray && (
                <div className="print-ability">
                  <div className="print-ability-name">Affray</div>
                  <div className="print-ability-text">{formatText(tactic.affray)}</div>
                </div>
              )}
              
              {tactic.strike && (
                <div className="print-ability">
                  <div className="print-ability-name">Strike</div>
                  <div className="print-ability-text">{formatText(tactic.strike)}</div>
                </div>
              )}
              
              {tactic.domination && (
                <div className="print-ability">
                  <div className="print-ability-name">Domination</div>
                  <div className="print-ability-text">{formatText(tactic.domination)}</div>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    );
  };

  const renderArtifactsPage = () => {
    const artifacts = getArtifactsAndTraits();
    const { pageRef, getScalingClass } = useDynamicScaling();
    
    if (artifacts.length === 0) return null;
    
    return (
      <div ref={pageRef} className={`print-page ${getScalingClass()}`}>
        <div className="print-page-header">
          <h1 className="print-page-title">Artifacts & Heroic Traits</h1>
        </div>
        
        <div className="print-content-columns">
          {artifacts.map((artifact, index) => {
            const abilities = getAbilities(artifact);
            return (
              <div key={index}>
                <h3>{formatText(artifact.name)}</h3>
                {abilities.map((ability, abilityIndex) => {
                  const timing = ability.characteristics.find(c => c.name === 'Timing');
                  const effect = ability.characteristics.find(c => c.name === 'Effect');
                  const declare = ability.characteristics.find(c => c.name === 'Declare');
                  const castingValue = ability.characteristics.find(c => c.name === 'Casting Value');
                  const chantingValue = ability.characteristics.find(c => c.name === 'Chanting Value');
                  const abilityKeywords = getAbilityKeywords(ability);
                  const emoji = getAbilityEmoji(ability);
                  
                  return (
                    <div key={abilityIndex} className="print-ability">
                      <div className="print-ability-name">
                        <span style={{ marginRight: '4px' }}>{emoji}</span>
                        {formatText(ability.name)}
                      </div>
                      {castingValue && <div className="print-ability-text"><strong>Casting:</strong> {formatText(castingValue.$text || '')}</div>}
                      {chantingValue && <div className="print-ability-text"><strong>Chanting:</strong> {formatText(chantingValue.$text || '')}</div>}
                      {timing && <div className="print-ability-text"><strong>Timing:</strong> {formatText(timing.$text || '')}</div>}
                      {declare && <div className="print-ability-text"><strong>Declare:</strong> {formatText(declare.$text || '')}</div>}
                      {effect && <div className="print-ability-text"><strong>Effect:</strong> {formatText(effect.$text || '')}</div>}
                      {abilityKeywords.length > 0 && (
                        <div className="print-ability-text"><strong>Keywords:</strong> {formatText(abilityKeywords.join(', '))}</div>
                      )}
                    </div>
                  );
                })}
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  return (
    <div className="unified-view">
      {renderArmyRulesPage()}
      {units.map(renderUnitPage)}
      {spellsAndPrayers.map(renderLorePage)}
      {renderBattleTacticsPage()}
      {renderArtifactsPage()}
    </div>
  );
};

export default PrintLayout;