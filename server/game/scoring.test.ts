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
  finalizeRound,
} from './scoring';
import { resolveSpinsPerRound, type ApiCategory, type ApiQuestion } from './types';
import { buildWheelSectors } from './wheel.js';
import { answerQuestion, respondToTokenPrompt, selectQuestion, spinWheel } from './engine';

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

describe('resolveSpinsPerRound', () => {
  it('uses 30 per round by default', () => {
    expect(resolveSpinsPerRound()).toEqual({ spinMode: 'per_round', spinsPerRound: 30 });
    expect(resolveSpinsPerRound(undefined, undefined)).toEqual({ spinMode: 'per_round', spinsPerRound: 30 });
  });

  it('keeps per-round totals', () => {
    expect(resolveSpinsPerRound(30, 'per_round').spinsPerRound).toBe(30);
    expect(resolveSpinsPerRound(20, 'per_round').spinsPerRound).toBe(20);
    expect(resolveSpinsPerRound(10, 'per_round').spinsPerRound).toBe(10);
  });

  it('splits total evenly across two rounds', () => {
    expect(resolveSpinsPerRound(10, 'total')).toEqual({ spinMode: 'total', spinsPerRound: 5 });
    expect(resolveSpinsPerRound(20, 'total')).toEqual({ spinMode: 'total', spinsPerRound: 10 });
    expect(resolveSpinsPerRound(30, 'total')).toEqual({ spinMode: 'total', spinsPerRound: 15 });
  });

  it('falls back to 30 per round for invalid values', () => {
    expect(resolveSpinsPerRound(7, 'per_round')).toEqual({ spinMode: 'per_round', spinsPerRound: 30 });
    expect(resolveSpinsPerRound(10, 'nope')).toEqual({ spinMode: 'per_round', spinsPerRound: 10 });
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

  it('subtracts points on wrong answer without token and stacks turn message', () => {
    const state = initGame(['Alice', 'Bob'], categories, makeQuestions());
    const withQuestion = {
      ...state,
      phase: 'show_question' as const,
      activeCell: { categoryIndex: 0, rowIndex: 0 },
    };
    const result = answerQuestion(withQuestion, 1);
    expect(result.players[0].roundScore).toBe(-200);
    expect(result.currentPlayerIndex).toBe(1);
    expect(result.message).toContain('wrong answer');
    expect(result.message).toContain('-200');
    expect(result.message).toContain('Bob, it is your turn');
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

  it('bankrupt clears round score and stacks announcer turn line', () => {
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
    expect(result.message).toContain('Bankrupt');
    expect(result.message).toContain('Bob, it is your turn');
  });

  it('lose turn without token stacks event and next turn', () => {
    const state = initGame(['Alice', 'Bob'], categories, makeQuestions());
    const loseIndex = state.wheelSectors.findIndex((s) => s.kind === 'lose_turn');
    const result = spinWheel(state, loseIndex);
    expect(result.currentPlayerIndex).toBe(1);
    expect(result.message).toContain('Lose Turn');
    expect(result.message).toContain('Bob, it is your turn');
  });

  it('announces prompt and A/B/C when selecting a text question', () => {
    const state = {
      ...initGame(['Alice', 'Bob'], categories, makeQuestions()),
      phase: 'pick_question' as const,
      pickCategoryIndex: 0,
      pickMode: 'forced' as const,
    };
    const result = selectQuestion(state, 0, 0);
    expect(result.message).toContain(`${state.categories[0].name} for 200`);
    expect(result.message).toContain(state.board[0][0].question.prompt);
    expect(result.message).toMatch(/A, .+\. B, .+\. C, .+/);
    expect(result.message).toContain('Select the correct answer');
  });

  it('skips long announcement for video questions', () => {
    const base = initGame(['Alice', 'Bob'], categories, makeQuestions());
    const board = base.board.map((col, ci) =>
      col.map((cell, ri) =>
        ci === 0 && ri === 0
          ? { ...cell, question: { ...cell.question, mediaType: 'video' as const } }
          : cell,
      ),
    );
    const state = {
      ...base,
      board,
      phase: 'pick_question' as const,
      pickCategoryIndex: 0,
      pickMode: 'forced' as const,
    };
    const result = selectQuestion(state, 0, 0);
    expect(result.message).toBe('Select the correct answer.');
  });

  it('uses total-mode even split and keeps it into round 2', () => {
    const state = initGame(['Alice', 'Bob'], categories, makeQuestions(), 10, 'total');
    expect(state.spinsRemaining).toBe(5);
    expect(state.spinsPerRound).toBe(5);
    expect(state.spinMode).toBe('total');
    const round2 = finalizeRound({ ...state, phase: 'round_end' });
    expect(round2.round).toBe(2);
    expect(round2.spinsRemaining).toBe(5);
  });

  it('ends round 1 on last-spin wrong answer', () => {
    const state = {
      ...initGame(['Alice', 'Bob'], categories, makeQuestions(), 10, 'total'),
      spinsRemaining: 0,
      phase: 'show_question' as const,
      activeCell: { categoryIndex: 0, rowIndex: 0 },
    };
    const result = answerQuestion(state, 1);
    expect(result.phase).toBe('round_end');
  });

  it('ends round when a token is used with no spins remaining', () => {
    const state = {
      ...initGame(['Alice', 'Bob'], categories, makeQuestions(), 10, 'total'),
      spinsRemaining: 0,
      phase: 'token_prompt' as const,
      tokenPromptReason: 'lose_turn' as const,
      players: initGame(['Alice', 'Bob'], categories, makeQuestions()).players.map((p, i) =>
        i === 0 ? { ...p, freeSpinTokens: 1 } : p,
      ),
    };
    const result = respondToTokenPrompt(state, true);
    expect(result.players[0].freeSpinTokens).toBe(0);
    expect(result.phase).toBe('round_end');
  });

  it('last spin category tells player the round ends after this question', () => {
    const state = {
      ...initGame(['Alice', 'Bob'], categories, makeQuestions(), 10, 'total'),
      spinsRemaining: 1,
    };
    const categorySector = state.wheelSectors.findIndex((s) => s.kind === 'category');
    const result = spinWheel(state, categorySector);
    expect(result.spinsRemaining).toBe(0);
    expect(result.phase).toBe('pick_question');
    expect(result.message).toMatch(/No spins left this round/i);
    expect(result.message).toMatch(/Round ends after this question/i);
    expect(result.message).not.toMatch(/spin again/i);

    const categoryIndex = result.pickCategoryIndex ?? 0;
    const shown = selectQuestion(result, categoryIndex, 0);
    expect(shown.phase).toBe('show_question');
    expect(shown.message).toMatch(/No spins left this round/i);
    expect(shown.message).not.toMatch(/spin again/i);
  });

  it('skips token prompt on last-spin lose turn and keeps tokens', () => {
    const base = initGame(['Alice', 'Bob'], categories, makeQuestions(), 10, 'total');
    const state = {
      ...base,
      spinsRemaining: 1,
      players: base.players.map((p, i) => (i === 0 ? { ...p, freeSpinTokens: 2 } : p)),
    };
    const loseIndex = state.wheelSectors.findIndex((s) => s.kind === 'lose_turn');
    const result = spinWheel(state, loseIndex);
    expect(result.phase).not.toBe('token_prompt');
    expect(['round_end', 'game_over']).toContain(result.phase);
    expect(result.players[0].freeSpinTokens).toBe(2);
  });

  it('skips token prompt on last-spin wrong answer and keeps tokens', () => {
    const base = initGame(['Alice', 'Bob'], categories, makeQuestions(), 10, 'total');
    const state = {
      ...base,
      spinsRemaining: 0,
      phase: 'show_question' as const,
      activeCell: { categoryIndex: 0, rowIndex: 0 },
      players: base.players.map((p, i) => (i === 0 ? { ...p, freeSpinTokens: 1 } : p)),
    };
    const result = answerQuestion(state, 1);
    expect(result.phase).not.toBe('token_prompt');
    expect(result.phase).toBe('round_end');
    expect(result.players[0].freeSpinTokens).toBe(1);
  });

  it('rejects spinWheel when no spins remain', () => {
    const state = {
      ...initGame(['Alice', 'Bob'], categories, makeQuestions(), 10, 'total'),
      spinsRemaining: 0,
    };
    const result = spinWheel(state, 0);
    expect(result).toBe(state);
    expect(result.spinsRemaining).toBe(0);
    expect(result.phase).toBe('ready_to_spin');
  });
});
