import type { GameState, WheelSector } from './types';
import {
  addFreeSpinToken,
  advanceToNextPlayer,
  applyScore,
  categoryHasRemainingQuestions,
  decrementSpins,
  finalizeRound,
  getAvailableCategories,
  getCurrentPlayer,
  getEffectivePoints,
  goBankrupt,
  shouldEndRound,
  useFreeSpinToken,
} from './scoring';

function updateCurrentPlayer(state: GameState, updater: (player: ReturnType<typeof getCurrentPlayer>) => ReturnType<typeof getCurrentPlayer>): GameState {
  const players = [...state.players];
  players[state.currentPlayerIndex] = updater(players[state.currentPlayerIndex]);
  return { ...state, players };
}

function lastSpinQuestionNote(state: GameState): string {
  return state.spinsRemaining <= 0 ? ' No spins left this round. Round ends after this question.' : '';
}

function beginPickQuestion(
  state: GameState,
  categoryIndex: number,
  mode: GameState['pickMode'],
  message: string,
): GameState {
  if (!categoryHasRemainingQuestions(state, categoryIndex)) {
    return {
      ...state,
      phase: 'ready_to_spin',
      message: `All questions in ${state.categories[categoryIndex].name} have been answered. Please spin again.`,
      pickCategoryIndex: undefined,
      pickMode: undefined,
    };
  }

  return {
    ...state,
    phase: 'pick_question',
    pickCategoryIndex: categoryIndex,
    pickMode: mode,
    message: `${message}${lastSpinQuestionNote(state)}`,
  };
}

function resolveSector(state: GameState, sector: WheelSector): GameState {
  const player = getCurrentPlayer(state);

  switch (sector.kind) {
    case 'category': {
      const categoryIndex = sector.categoryIndex!;
      const categoryName = state.categories[categoryIndex].name;
      return beginPickQuestion(
        state,
        categoryIndex,
        'forced',
        `Your category is ${categoryName}. Select a point value.`,
      );
    }
    case 'players_choice': {
      const available = getAvailableCategories(state);
      if (available.length === 0) {
        return { ...state, phase: 'ready_to_spin', message: 'No questions remain. Please spin again.' };
      }
      return {
        ...state,
        phase: 'pick_question',
        pickMode: 'players_choice',
        pickCategoryIndex: undefined,
        message: `${player.name}, you spun Player's Choice. Please select a category.${lastSpinQuestionNote(state)}`,
      };
    }
    case 'opponents_choice': {
      const available = getAvailableCategories(state);
      if (available.length === 0) {
        return { ...state, phase: 'ready_to_spin', message: 'No questions remain. Please spin again.' };
      }
      return {
        ...state,
        phase: 'pick_question',
        pickMode: 'opponents_choice',
        pickCategoryIndex: undefined,
        message: `${player.name} spun Opponent's Choice. Opponents, select a category.${lastSpinQuestionNote(state)}`,
      };
    }
    case 'free_spin': {
      const updated = updateCurrentPlayer(state, (p) => addFreeSpinToken(p));
      const spinAgain = state.spinsRemaining <= 0 ? '' : ' Please spin again.';
      return {
        ...updated,
        phase: 'ready_to_spin',
        message: `${player.name} spun Free Spin! Save this token until you need it.${spinAgain}`,
      };
    }
    case 'lose_turn': {
      if (player.freeSpinTokens > 0) {
        if (state.spinsRemaining <= 0) {
          return {
            ...state,
            phase: 'ready_to_spin',
            message: `${player.name} spun Lose Turn. No spins left this round — token(s) carry forward.`,
          };
        }
        return {
          ...state,
          phase: 'token_prompt',
          tokenPromptReason: 'lose_turn',
          message: `${player.name} spun Lose Turn. You have ${player.freeSpinTokens} free spin token(s). Use one to spin again?`,
        };
      }
      return advanceToNextPlayer(
        state,
        `${player.name} spun Lose Turn and has no free spin tokens. Turn lost.`,
      );
    }
    case 'bankrupt': {
      const updated = updateCurrentPlayer(state, (p) => goBankrupt(p));
      return advanceToNextPlayer(
        updated,
        `${player.name} spun Bankrupt! All points for this round are lost. Turn over.`,
      );
    }
    default:
      return state;
  }
}

function maybeEndRound(state: GameState): GameState {
  if (!shouldEndRound(state)) return state;
  if (state.round === 2) {
    return finalizeRound(state);
  }
  return {
    ...state,
    phase: 'round_end',
    message: 'Round 1 complete! Click Continue to start Round 2 with doubled points.',
  };
}

export function spinWheel(state: GameState, sectorIndex: number): GameState {
  if (state.phase !== 'ready_to_spin' && state.phase !== 'spinning') {
    return state;
  }
  if (state.spinsRemaining <= 0) {
    return state;
  }

  const sector = state.wheelSectors[sectorIndex];
  let nextState: GameState = {
    ...state,
    phase: 'spinning',
    lastSpinIndex: sectorIndex,
  };

  nextState = decrementSpins(nextState);
  nextState = resolveSector(nextState, sector);

  if (nextState.phase === 'token_prompt' || nextState.phase === 'pick_question' || nextState.phase === 'show_question') {
    return nextState;
  }

  return maybeEndRound(nextState);
}

export function selectCategory(state: GameState, categoryIndex: number): GameState {
  if (state.phase !== 'pick_question') return state;

  if (state.pickMode === 'forced' && state.pickCategoryIndex !== categoryIndex) {
    return state;
  }

  const player = getCurrentPlayer(state);
  let message = `Your category is ${state.categories[categoryIndex].name}. Select a point value.`;

  if (state.pickMode === 'players_choice') {
    message = `${player.name} chose ${state.categories[categoryIndex].name}. Select a point value.`;
  } else if (state.pickMode === 'opponents_choice') {
    message = `Opponents chose ${state.categories[categoryIndex].name} for ${player.name}. Select a point value.`;
  }

  return beginPickQuestion(state, categoryIndex, state.pickMode, message);
}

export function buildQuestionAnnouncement(state: GameState, categoryIndex: number, rowIndex: number): string {
  const cell = state.board[categoryIndex][rowIndex];
  const media = cell.question.mediaType;
  const note = lastSpinQuestionNote(state);
  if (media === 'video' || (media as string) === 'audio') {
    return `Select the correct answer.${note}`;
  }
  const category = state.categories[categoryIndex].name;
  const points = getEffectivePoints(cell.question.basePointValue, state.round);
  const [optionA, optionB, optionC] = cell.question.options;
  return `${category} for ${points}. ${cell.question.prompt} A, ${optionA}. B, ${optionB}. C, ${optionC}. Select the correct answer.${note}`;
}

export function selectQuestion(state: GameState, categoryIndex: number, rowIndex: number): GameState {
  if (state.phase !== 'pick_question') return state;
  if (state.pickCategoryIndex !== undefined && state.pickCategoryIndex !== categoryIndex) return state;

  const cell = state.board[categoryIndex][rowIndex];
  if (cell.answered) return state;

  return {
    ...state,
    phase: 'show_question',
    activeCell: { categoryIndex, rowIndex },
    message: buildQuestionAnnouncement(state, categoryIndex, rowIndex),
  };
}

export function answerQuestion(state: GameState, selectedOption: number): GameState {
  if (state.phase !== 'show_question' || !state.activeCell) return state;

  const { categoryIndex, rowIndex } = state.activeCell;
  const cell = state.board[categoryIndex][rowIndex];
  const points = getEffectivePoints(cell.question.basePointValue, state.round);
  const isCorrect = selectedOption === cell.question.correctOption;
  const player = getCurrentPlayer(state);

  const board = state.board.map((col, ci) =>
    col.map((c, ri) => (ci === categoryIndex && ri === rowIndex ? { ...c, answered: true } : c)),
  );

  if (isCorrect) {
    const updated = updateCurrentPlayer({ ...state, board }, (p) => applyScore(p, points));
    return maybeEndRound({
      ...updated,
      phase: 'ready_to_spin',
      activeCell: undefined,
      pickCategoryIndex: undefined,
      pickMode: undefined,
      message: `${player.name}, correct! +${points} points. Score: ${updated.players[state.currentPlayerIndex].roundScore}. Please spin again.`,
    });
  }

  const penalized = updateCurrentPlayer({ ...state, board }, (p) => applyScore(p, -points));

  if (player.freeSpinTokens > 0) {
    if (state.spinsRemaining <= 0) {
      return maybeEndRound({
        ...penalized,
        activeCell: undefined,
        pickCategoryIndex: undefined,
        pickMode: undefined,
        message: `${player.name}, wrong answer. -${points} points. No spins left this round — token(s) carry forward.`,
      });
    }
    return {
      ...penalized,
      phase: 'token_prompt',
      tokenPromptReason: 'wrong_answer',
      activeCell: undefined,
      message: `${player.name}, wrong answer. -${points} points. You have ${player.freeSpinTokens} free spin token(s). Use one to spin again?`,
    };
  }

  return maybeEndRound(
    advanceToNextPlayer(
      {
        ...penalized,
        activeCell: undefined,
        pickCategoryIndex: undefined,
        pickMode: undefined,
      },
      `${player.name}, wrong answer. -${points} points. No free spin tokens — turn lost.`,
    ),
  );
}

export function respondToTokenPrompt(state: GameState, useToken: boolean): GameState {
  if (state.phase !== 'token_prompt') return state;

  const player = getCurrentPlayer(state);
  const reason = state.tokenPromptReason;

  if (useToken && player.freeSpinTokens > 0) {
    const updated = updateCurrentPlayer(state, (p) => useFreeSpinToken(p));
    return maybeEndRound({
      ...updated,
      phase: 'ready_to_spin',
      tokenPromptReason: undefined,
      message: `${player.name} used a free spin token. Please spin again.`,
    });
  }

  const reasonText = reason === 'lose_turn' ? 'Lose Turn' : 'wrong answer';
  return maybeEndRound(
    advanceToNextPlayer(
      { ...state, tokenPromptReason: undefined },
      `${player.name} declined a token after ${reasonText}. Turn lost.`,
    ),
  );
}

export function continueAfterRoundEnd(state: GameState): GameState {
  if (state.phase !== 'round_end') return state;
  const finalized = finalizeRound(state);
  return { ...finalized, phase: 'ready_to_spin' };
}
