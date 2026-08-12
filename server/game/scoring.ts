import type { ApiCategory, ApiQuestion, BoardCell, GameState, Player, SpinMode } from './types';
import { MAX_SPINS_PER_ROUND, POINT_VALUES, resolveSpinsPerRound } from './types';
import { buildWheelSectors } from './wheel.js';

export function createPlayer(name: string): Player {
  return {
    name,
    roundScore: 0,
    totalScore: 0,
    round1Score: 0,
    round2Score: 0,
    freeSpinTokens: 0,
  };
}

export function selectRandomCategories(allCategories: ApiCategory[], count = 6): ApiCategory[] {
  const shuffled = [...allCategories].sort(() => Math.random() - 0.5);
  return shuffled.slice(0, Math.min(count, shuffled.length));
}

export function buildBoard(categories: ApiCategory[], questions: ApiQuestion[]): BoardCell[][] {
  return categories.map((category, categoryIndex) => {
    const categoryQuestions = questions.filter((q) => q.category_id === category.id);
    const shuffled = [...categoryQuestions].sort(() => Math.random() - 0.5);

    return POINT_VALUES.map((pointValue, rowIndex) => {
      const match =
        shuffled.find((q) => q.point_value === pointValue) ??
        shuffled[rowIndex] ??
        categoryQuestions[rowIndex];

      if (!match) {
        throw new Error(`Missing question for category ${category.name} at ${pointValue} points`);
      }

      return {
        categoryIndex,
        rowIndex,
        answered: false,
        question: {
          id: match.id,
          prompt: match.prompt,
          options: [match.option_a, match.option_b, match.option_c] as [string, string, string],
          correctOption: match.correct_option,
          basePointValue: match.point_value,
          mediaType: match.media_type,
          mediaUrl: match.media_url,
        },
      };
    });
  });
}

export function getEffectivePoints(basePoints: number, round: 1 | 2): number {
  return round === 2 ? basePoints * 2 : basePoints;
}

export function getCurrentPlayer(state: GameState): Player {
  return state.players[state.currentPlayerIndex];
}

export function categoryHasRemainingQuestions(state: GameState, categoryIndex: number): boolean {
  return state.board[categoryIndex].some((cell) => !cell.answered);
}

export function getAvailableCategories(state: GameState): number[] {
  return state.board
    .map((_, index) => index)
    .filter((index) => categoryHasRemainingQuestions(state, index));
}

export function applyScore(player: Player, delta: number): Player {
  return { ...player, roundScore: player.roundScore + delta };
}

export function goBankrupt(player: Player): Player {
  return { ...player, roundScore: 0 };
}

export function addFreeSpinToken(player: Player): Player {
  return { ...player, freeSpinTokens: player.freeSpinTokens + 1 };
}

export function useFreeSpinToken(player: Player): Player {
  return { ...player, freeSpinTokens: Math.max(0, player.freeSpinTokens - 1) };
}

export function advanceToNextPlayer(state: GameState, eventMessage?: string): GameState {
  const nextIndex = (state.currentPlayerIndex + 1) % state.players.length;
  const nextPlayer = state.players[nextIndex];
  const turnLine = `${nextPlayer.name}, it is your turn. Please spin the wheel.`;
  const trimmed = eventMessage?.trim();
  return {
    ...state,
    currentPlayerIndex: nextIndex,
    phase: 'ready_to_spin',
    pickCategoryIndex: undefined,
    pickMode: undefined,
    activeCell: undefined,
    tokenPromptReason: undefined,
    message: trimmed ? `${trimmed} ${turnLine}` : turnLine,
  };
}

export function finalizeRound(state: GameState): GameState {
  const players = state.players.map((player) => {
    const roundScore = player.roundScore;
    if (state.round === 1) {
      return {
        ...player,
        round1Score: roundScore,
        totalScore: player.totalScore + roundScore,
        roundScore: 0,
      };
    }
    return {
      ...player,
      round2Score: roundScore,
      totalScore: player.totalScore + roundScore,
      roundScore: 0,
    };
  });

  if (state.round === 1) {
    const firstPlayer = players[0];
    return {
      ...state,
      players,
      round: 2,
      spinsRemaining: state.spinsPerRound ?? MAX_SPINS_PER_ROUND,
      board: state.board.map((col) => col.map((cell) => ({ ...cell, answered: false }))),
      wheelSectors: buildWheelSectors(state.categories),
      currentPlayerIndex: 0,
      phase: 'ready_to_spin',
      message: `Round 1 complete! Round 2 begins with doubled point values. ${firstPlayer.name}, please spin the wheel.`,
      pickCategoryIndex: undefined,
      pickMode: undefined,
      activeCell: undefined,
      tokenPromptReason: undefined,
      roundComplete: false,
    };
  }

  return {
    ...state,
    players,
    phase: 'game_over',
    message: 'Game over! Check the final scores.',
    roundComplete: true,
  };
}

export function decrementSpins(state: GameState): GameState {
  return { ...state, spinsRemaining: state.spinsRemaining - 1 };
}

export function shouldEndRound(state: GameState): boolean {
  return state.spinsRemaining <= 0;
}

export function determineWinner(players: Player[]): Player {
  return [...players].sort((a, b) => b.totalScore - a.totalScore)[0];
}

export function initGame(
  playerNames: string[],
  categories: ApiCategory[],
  questions: ApiQuestion[],
  spins?: number,
  spinMode?: SpinMode | string,
): GameState {
  const selectedCategories = selectRandomCategories(categories, 6);
  const board = buildBoard(selectedCategories, questions);
  const players = playerNames.map(createPlayer);
  const resolved = resolveSpinsPerRound(spins, spinMode);

  return {
    players,
    currentPlayerIndex: 0,
    round: 1,
    spinsRemaining: resolved.spinsPerRound,
    spinsPerRound: resolved.spinsPerRound,
    spinMode: resolved.spinMode,
    categories: selectedCategories,
    board,
    wheelSectors: buildWheelSectors(selectedCategories),
    phase: 'ready_to_spin',
    message: `${players[0].name}, it is your turn. Please spin the wheel.`,
  };
}
