export const POINT_VALUES = [200, 400, 600, 800, 1000] as const;
export const MAX_SPINS_PER_ROUND = 30;
export const ALLOWED_SPIN_TOTALS = [10, 20, 30] as const;
export type AllowedSpinTotal = (typeof ALLOWED_SPIN_TOTALS)[number];
export type SpinMode = 'per_round' | 'total';

export function resolveSpinsPerRound(
  spins?: number,
  spinMode?: string,
): { spinsPerRound: number; spinMode: SpinMode } {
  const mode: SpinMode = spinMode === 'total' ? 'total' : 'per_round';
  const n = ALLOWED_SPIN_TOTALS.includes(spins as AllowedSpinTotal)
    ? (spins as AllowedSpinTotal)
    : MAX_SPINS_PER_ROUND;
  return { spinMode: mode, spinsPerRound: mode === 'total' ? n / 2 : n };
}

export interface ApiCategory {
  id: number;
  name: string;
}

export type MediaType = 'image' | 'video';

export interface ApiQuestion {
  id: number;
  category_id: number;
  prompt: string;
  option_a: string;
  option_b: string;
  option_c: string;
  correct_option: number;
  point_value: number;
  media_type?: MediaType | null;
  media_url?: string | null;
}

export type SectorKind =
  | 'category'
  | 'lose_turn'
  | 'free_spin'
  | 'bankrupt'
  | 'players_choice'
  | 'opponents_choice';

export interface WheelSector {
  kind: SectorKind;
  categoryIndex?: number;
  label: string;
}

export interface BoardQuestion {
  id: number;
  prompt: string;
  options: [string, string, string];
  correctOption: number;
  basePointValue: number;
  mediaType?: MediaType | null;
  mediaUrl?: string | null;
}

export interface BoardCell {
  categoryIndex: number;
  rowIndex: number;
  question: BoardQuestion;
  answered: boolean;
}

export interface Player {
  name: string;
  roundScore: number;
  totalScore: number;
  round1Score: number;
  round2Score: number;
  freeSpinTokens: number;
}

export type GamePhase =
  | 'ready_to_spin'
  | 'spinning'
  | 'pick_question'
  | 'show_question'
  | 'token_prompt'
  | 'round_end'
  | 'game_over';

export type TokenPromptReason = 'lose_turn' | 'wrong_answer';

export interface GameState {
  players: Player[];
  currentPlayerIndex: number;
  round: 1 | 2;
  spinsRemaining: number;
  spinsPerRound: number;
  spinMode?: SpinMode;
  categories: ApiCategory[];
  board: BoardCell[][];
  wheelSectors: WheelSector[];
  phase: GamePhase;
  message: string;
  pickCategoryIndex?: number;
  pickMode?: 'forced' | 'players_choice' | 'opponents_choice';
  activeCell?: { categoryIndex: number; rowIndex: number };
  tokenPromptReason?: TokenPromptReason;
  lastSpinIndex?: number;
  roundComplete?: boolean;
}

export interface GameAction {
  type: string;
  [key: string]: unknown;
}
