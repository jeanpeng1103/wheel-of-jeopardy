import type { ApiCategory, WheelSector } from './types';

function shuffle<T>(array: T[]): T[] {
  const copy = [...array];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function buildWheelSectors(categories: ApiCategory[]): WheelSector[] {
  const categorySectors: WheelSector[] = categories.map((cat, index) => ({
    kind: 'category',
    categoryIndex: index,
    label: cat.name,
  }));

  const specialSectors: WheelSector[] = [
    { kind: 'lose_turn', label: 'Lose Turn' },
    { kind: 'free_spin', label: 'Free Spin' },
    { kind: 'bankrupt', label: 'Bankrupt' },
    { kind: 'players_choice', label: "Player's Choice" },
    { kind: 'opponents_choice', label: "Opponent's Choice" },
  ];

  return shuffle([...categorySectors, ...specialSectors]);
}

export function pickRandomSectorIndex(sectors: WheelSector[]): number {
  return Math.floor(Math.random() * sectors.length);
}

export function sectorColor(kind: WheelSector['kind']): string {
  switch (kind) {
    case 'category':
      return '#1e4d8c';
    case 'lose_turn':
    case 'bankrupt':
      return '#b91c1c';
    case 'free_spin':
      return '#15803d';
    case 'players_choice':
    case 'opponents_choice':
      return '#a16207';
    default:
      return '#374151';
  }
}
