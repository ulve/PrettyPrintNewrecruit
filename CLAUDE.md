# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

This repository contains a single Age of Sigmar army roster file (`morathi.json`) in BattleScribe format. The file represents a Daughters of Khaine army list with detailed unit configurations, abilities, and battle tactics.

## Data Structure

The project consists of one main data file:

- `morathi.json` - A BattleScribe roster export containing:
  - Army composition and unit selections
  - Battle traits, formations, and tactics
  - Manifestations of Khaine (endless spells/invocations)
  - Prayer and spell lores
  - Detailed unit profiles with weapons, abilities, and characteristics

## File Format

The JSON follows BattleScribe's roster export schema with:
- Nested selections representing army units and upgrades
- Profiles containing game statistics and abilities
- Categories for unit classification (ORDER, DAUGHTERS OF KHAINE, etc.)
- Costs and limits for army building constraints

## Working with the Data

When analyzing or modifying the roster:
- The file is large (~40k+ tokens) - use targeted searches or limit parameters when reading
- Key sections are nested under `roster.forces[0].selections[]`
- Unit profiles contain characteristics like Move, Health, Save, etc.
- Abilities are structured with timing, declare, and effect fields
- Weapons have attack profiles with Hit, Wound, Rend, and Damage values

## Development Notes

- No build system, package.json, or tests are present
- This appears to be a data-only repository for tabletop gaming roster management
- The JSON structure follows Games Workshop's Age of Sigmar 4th edition rules format