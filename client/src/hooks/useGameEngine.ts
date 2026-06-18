import { useCallback, useReducer } from 'react';
import type { ApiCategory, ApiQuestion, GameState } from '../game/types';
import {
  answerQuestion,
  continueAfterRoundEnd,
  respondToTokenPrompt,
  selectCategory,
  selectQuestion,
  spinWheel,
} from '../game/engine';
import { initGame } from '../game/scoring';
import { pickRandomSectorIndex } from '../game/wheel';

type Action =
  | { type: 'INIT'; playerNames: string[]; categories: ApiCategory[]; questions: ApiQuestion[] }
  | { type: 'SPIN' }
  | { type: 'SPIN_COMPLETE'; sectorIndex: number }
  | { type: 'SELECT_CATEGORY'; categoryIndex: number }
  | { type: 'SELECT_QUESTION'; categoryIndex: number; rowIndex: number }
  | { type: 'ANSWER'; selectedOption: number }
  | { type: 'TOKEN_RESPONSE'; useToken: boolean }
  | { type: 'CONTINUE_ROUND' };

function reducer(state: GameState | null, action: Action): GameState | null {
  if (action.type === 'INIT') {
    return initGame(action.playerNames, action.categories, action.questions);
  }
  if (!state) return null;

  switch (action.type) {
    case 'SPIN':
      return { ...state, phase: 'spinning' };
    case 'SPIN_COMPLETE':
      return spinWheel(state, action.sectorIndex);
    case 'SELECT_CATEGORY':
      return selectCategory(state, action.categoryIndex);
    case 'SELECT_QUESTION':
      return selectQuestion(state, action.categoryIndex, action.rowIndex);
    case 'ANSWER':
      return answerQuestion(state, action.selectedOption);
    case 'TOKEN_RESPONSE':
      return respondToTokenPrompt(state, action.useToken);
    case 'CONTINUE_ROUND':
      return continueAfterRoundEnd(state);
    default:
      return state;
  }
}

export function useGameEngine() {
  const [state, dispatch] = useReducer(reducer, null);

  const startGame = useCallback(
    (playerNames: string[], categories: ApiCategory[], questions: ApiQuestion[]) => {
      dispatch({ type: 'INIT', playerNames, categories, questions });
    },
    [],
  );

  const spin = useCallback(() => {
    if (!state || state.phase !== 'ready_to_spin') return;
    dispatch({ type: 'SPIN' });
    const sectorIndex = pickRandomSectorIndex(state.wheelSectors);
    setTimeout(() => dispatch({ type: 'SPIN_COMPLETE', sectorIndex }), 2200);
  }, [state]);

  const pickCategory = useCallback((categoryIndex: number) => {
    dispatch({ type: 'SELECT_CATEGORY', categoryIndex });
  }, []);

  const pickQuestion = useCallback((categoryIndex: number, rowIndex: number) => {
    dispatch({ type: 'SELECT_QUESTION', categoryIndex, rowIndex });
  }, []);

  const submitAnswer = useCallback((selectedOption: number) => {
    dispatch({ type: 'ANSWER', selectedOption });
  }, []);

  const respondToken = useCallback((useToken: boolean) => {
    dispatch({ type: 'TOKEN_RESPONSE', useToken });
  }, []);

  const continueRound = useCallback(() => {
    dispatch({ type: 'CONTINUE_ROUND' });
  }, []);

  return {
    state,
    startGame,
    spin,
    pickCategory,
    pickQuestion,
    submitAnswer,
    respondToken,
    continueRound,
  };
}
