import { describe, expect, it } from 'vitest';
import {
  applyScore,
  createPlayer,
  getEffectivePoints,
  goBankrupt,
  addFreeSpinToken,
  useFreeSpinToken,
  determineWinner,
  initGame,
} from './scoring';
import type { ApiCategory, ApiQuestion } from './types';
import { buildWheelSectors } from './wheel';
import { answerQuestion, respondToTokenPrompt, spinWheel } from './engine';

const categories: ApiCategory[] = [
  { id: 1, name: 'Science' },
  { id: 2, name: 'History' },
  { id: 3, name: 'Geography' },
  { id: 4, name: 'Literature' },
  { id: 5, name: 'Sports' },
  { id: 6, name: 'Art' },
];

function makeQuestions(): ApiQuestion[] {
  const qs: ApiQuestion[] = [];
  let id = 1;
  for (const cat of categories) {
    for (const points of [200, 400, 600, 800, 1000]) {
      qs.push({
        id: id++,
        category_id: cat.id,
        prompt: `Question ${points} for ${cat.name}`,
        option_a: 'A',
        option_b: 'B',
        option_c: 'C',
        correct_option: 0,
        point_value: points,
      });
    }
  }
  return qs;
}

describe('scoring', () => {
  it('doubles points in round 2', () => {
    expect(getEffectivePoints(400, 1)).toBe(400);
    expect(getEffectivePoints(400, 2)).toBe(800);
  });

  it('allows negative scores', () => {
    const player = createPlayer('Test');
    const updated = applyScore(player, -300);
    expect(updated.roundScore).toBe(-300);
  });

  it('bankrupt resets round score only', () => {
    const player = { ...createPlayer('Test'), roundScore: 500, totalScore: 200 };
    const busted = goBankrupt(player);
    expect(busted.roundScore).toBe(0);
    expect(busted.totalScore).toBe(200);
  });

  it('manages free spin tokens', () => {
    let player = createPlayer('Test');
    player = addFreeSpinToken(player);
    expect(player.freeSpinTokens).toBe(1);
    player = useFreeSpinToken(player);
    expect(player.freeSpinTokens).toBe(0);
  });

  it('determines winner by total score', () => {
    const players = [
      { ...createPlayer('A'), totalScore: 100 },
      { ...createPlayer('B'), totalScore: 250 },
    ];
    expect(determineWinner(players).name).toBe('B');
  });
});

describe('wheel', () => {
  it('builds 11 sectors for 6 categories', () => {
    const sectors = buildWheelSectors(categories);
    expect(sectors).toHaveLength(11);
    expect(sectors.filter((s) => s.kind === 'category')).toHaveLength(6);
  });
});

describe('engine', () => {
  it('awards points on correct answer', () => {
    const state = initGame(['Alice', 'Bob'], categories, makeQuestions());
    const categoryIndex = 0;
    const withPick = {
      ...state,
      phase: 'pick_question' as const,
      pickCategoryIndex: categoryIndex,
      pickMode: 'forced' as const,
    };
    const withQuestion = {
      ...withPick,
      phase: 'show_question' as const,
      activeCell: { categoryIndex, rowIndex: 0 },
    };
    const result = answerQuestion(withQuestion, 0);
    expect(result.players[0].roundScore).toBe(200);
    expect(result.phase).toBe('ready_to_spin');
  });

  it('subtracts points on wrong answer without token', () => {
    const state = initGame(['Alice', 'Bob'], categories, makeQuestions());
    const withQuestion = {
      ...state,
      phase: 'show_question' as const,
      activeCell: { categoryIndex: 0, rowIndex: 0 },
    };
    const result = answerQuestion(withQuestion, 1);
    expect(result.players[0].roundScore).toBe(-200);
    expect(result.currentPlayerIndex).toBe(1);
  });

  it('allows token redemption after lose turn', () => {
    let state = initGame(['Alice', 'Bob'], categories, makeQuestions());
    state = {
      ...state,
      players: state.players.map((p, i) =>
        i === 0 ? { ...p, freeSpinTokens: 1 } : p,
      ),
      phase: 'token_prompt',
      tokenPromptReason: 'lose_turn',
    };
    const result = respondToTokenPrompt(state, true);
    expect(result.players[0].freeSpinTokens).toBe(0);
    expect(result.phase).toBe('ready_to_spin');
  });

  it('bankrupt clears round score and advances turn', () => {
    let state = initGame(['Alice', 'Bob'], categories, makeQuestions());
    state = {
      ...state,
      players: state.players.map((p, i) =>
        i === 0 ? { ...p, roundScore: 800 } : p,
      ),
    };
    const bankruptIndex = state.wheelSectors.findIndex((s) => s.kind === 'bankrupt');
    const result = spinWheel(state, bankruptIndex);
    expect(result.players[0].roundScore).toBe(0);
    expect(result.currentPlayerIndex).toBe(1);
  });
});
