import React, { useState } from 'react';
import type { BattleScribeData, Selection } from '../types/battlescribe';
import PrintLayout from './PrintLayout';
import './RosterView.css';

const RosterView: React.FC = () => {
  const [rosterData, setRosterData] = useState<BattleScribeData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState(false);

  const handleFileUpload = async (file: File) => {
    setLoading(true);
    setError(null);
    
    try {
      if (!file.name.endsWith('.json')) {
        throw new Error('Please upload a JSON file');
      }
      
      const text = await file.text();
      const data: BattleScribeData = JSON.parse(text);
      setRosterData(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to parse roster file');
    } finally {
      setLoading(false);
    }
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragOver(false);
    
    const files = e.dataTransfer.files;
    if (files.length > 0) {
      handleFileUpload(files[0]);
    }
  };

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragOver(true);
  };

  const handleDragLeave = () => {
    setDragOver(false);
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      handleFileUpload(files[0]);
    }
  };

  const getUnits = (roster: any): Selection[] => {
    const units: Selection[] = [];
    const seenUnits = new Set<string>();
    
    // Only check nested forces (regiments) - this is where actual units are
    if (roster.forces && roster.forces[0] && roster.forces[0].forces) {
      for (const nestedForce of roster.forces[0].forces) {
        if (nestedForce.selections) {
          for (const selection of nestedForce.selections) {
            if (selection.type === 'unit' && !seenUnits.has(selection.name)) {
              units.push(selection);
              seenUnits.add(selection.name);
            }
          }
        }
      }
    }
    
    // Also check manifestations from main selections (endless spells)
    if (roster.forces && roster.forces[0] && roster.forces[0].selections) {
      const mainSelections = roster.forces[0].selections;
      for (const selection of mainSelections) {
        if (selection.selections) {
          addManifestationsFromSelections(selection.selections, units, seenUnits);
        }
      }
    }
    
    return units;
  };

  const addManifestationsFromSelections = (selections: Selection[], units: Selection[], seenUnits: Set<string>): void => {
    for (const selection of selections) {
      if (selection.type === 'unit' && 
          selection.profiles?.some(p => p.typeName === 'Manifestation') &&
          !seenUnits.has(selection.name)) {
        units.push(selection);
        seenUnits.add(selection.name);
      }
      
      if (selection.selections) {
        addManifestationsFromSelections(selection.selections, units, seenUnits);
      }
    }
  };

  const getBattleTraits = (selections: Selection[]): Selection[] => {
    return selections.filter(selection => 
      selection.name.includes('Battle Trait') || 
      selection.name.includes('Battle Formation')
    );
  };

  const getSpellsAndPrayers = (selections: Selection[]): Selection[] => {
    const spellsAndPrayers: Selection[] = [];
    
    for (const selection of selections) {
      // Skip generic parent lore selections, only get the specific chosen lores
      if (selection.name === 'Spell Lore' || selection.name === 'Prayer Lore') {
        // Look for the actual selected lore in the nested selections
        if (selection.selections) {
          spellsAndPrayers.push(...getSpellsAndPrayers(selection.selections));
        }
        continue;
      }
      
      if (selection.name.includes('Lore of') || 
          selection.name.includes('Prayers of') ||
          (selection.name.includes('Prayer') && !selection.name.includes('Lore')) ||
          (selection.name.includes('Spell') && !selection.name.includes('Lore'))) {
        // Exclude manifestation lores since they're now on the manifestation unit pages
        if (!selection.name.includes('Manifestation')) {
          spellsAndPrayers.push(selection);
        }
      }
      
      if (selection.selections) {
        spellsAndPrayers.push(...getSpellsAndPrayers(selection.selections));
      }
    }
    
    return spellsAndPrayers;
  };

  if (!rosterData && !loading && !error) {
    return (
      <div className="roster-container">
        <div 
          className={`file-upload-area ${dragOver ? 'drag-over' : ''}`}
          onDrop={handleDrop}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
        >
          <div className="upload-content">
            <h2>Upload BattleScribe Roster</h2>
            <p>Drag & drop your .json roster file here or click to browse</p>
            <input
              type="file"
              accept=".json"
              onChange={handleFileSelect}
              className="file-input"
              id="file-input"
            />
            <label htmlFor="file-input" className="upload-button">
              Choose File
            </label>
          </div>
        </div>
      </div>
    );
  }

  if (loading) {
    return <div className="loading">Loading roster...</div>;
  }

  if (error) {
    return (
      <div className="error">
        Error: {error}
        <button onClick={() => {setError(null); setRosterData(null);}} className="retry-button">
          Try Again
        </button>
      </div>
    );
  }

  const roster = rosterData!.roster;
  const allSelections = roster.forces[0]?.selections || [];
  const units = getUnits(roster);
  const battleTraits = getBattleTraits(allSelections);
  const spellsAndPrayers = getSpellsAndPrayers(allSelections);

  // const totalPoints = roster.costs.find(cost => cost.name === 'pts')?.value || 0;

  return (
    <div className="roster-container">
      {/* Print Button - Only visible on screen */}
      <div className="roster-header no-print">
        <button onClick={() => window.print()} className="print-button">
          🖨️ Print Roster
        </button>
      </div>

      {/* Unified Layout - Same for screen and print */}
      <PrintLayout 
        rosterData={rosterData!}
        units={units}
        battleTraits={battleTraits}
        spellsAndPrayers={spellsAndPrayers}
      />
    </div>
  );
};

export default RosterView;