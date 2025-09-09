# AoS Roster Viewer

A React TypeScript application that displays Age of Sigmar army rosters from BattleScribe in a modern, fantasy-themed, and printable format.

## Features

- **Fantasy Theme**: Dark, gothic styling with gold accents inspired by Age of Sigmar aesthetics
- **Compact Layout**: Efficient card-based design that maximizes information density
- **Print-Friendly**: Optimized print styles with black-and-white formatting
- **TypeScript**: Full type safety for BattleScribe data structures
- **Responsive**: Works on desktop and mobile devices

## Getting Started

1. Install dependencies:
   ```bash
   npm install
   ```

2. Start the development server:
   ```bash
   npm run dev
   ```

3. Open http://localhost:5173 in your browser

## Usage

The application automatically loads the `morathi.json` roster file from the public directory and displays:

- **Army Rules**: Battle traits, formations, and tactics
- **Units**: Complete unit cards with stats, weapons, and abilities
- **Spells & Prayers**: Manifestations, lore selections, and prayers

### Printing

Click the "Print Roster" button to generate a print-friendly version of your roster. The print styles automatically convert the dark theme to black-and-white for better readability.

## Project Structure

```
src/
├── components/
│   ├── RosterView.tsx     # Main roster display component
│   ├── RosterView.css     # Roster styling
│   ├── UnitCard.tsx       # Individual unit card component
│   └── UnitCard.css       # Unit card styling
├── types/
│   └── battlescribe.ts    # TypeScript interfaces for data
├── utils/
│   └── dataParser.ts      # Data parsing utilities
└── App.tsx                # Main app component
```

## Data Format

The application expects BattleScribe roster exports in JSON format. Place your roster file as `morathi.json` in the `public/` directory.

## Development Commands

- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm run preview` - Preview production build
- `npm run lint` - Run ESLint
