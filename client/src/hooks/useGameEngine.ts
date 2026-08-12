import { useCallback, useState } from 'react';
import type { GameState, SpinMode } from '../game/types';

export function useGameEngine() {
  const [state, setState] = useState<GameState | null>(null);

  const startGame = useCallback(
    async (playerNames: string[], spins?: number, spinMode?: SpinMode) => {
      try {
        const res = await fetch('/api/game/start', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ playerNames, spins, spinMode }),
        });
        if (!res.ok) throw new Error('Failed to start game session');
        const data = await res.json();
        setState(data);
      } catch (err) {
        console.error('[FRONTEND ERROR] Game initialization failed:', err);
      }
    },
    []
  );

  const spin = useCallback(async () => {
    if (!state || state.phase !== 'ready_to_spin' || state.spinsRemaining <= 0) return;

    try {
      const res = await fetch('/api/game/spin', { method: 'POST' });
      if (!res.ok) throw new Error('Spin action rejected by server');
      const incomingServerState = await res.json();

      // Apply remaining immediately so the last-spin badge goes 1 → 0 during the animation.
      // Delay full phase (pick_question / round_end) until the wheel lands.
      setState((prev) =>
        prev
          ? {
              ...prev,
              phase: 'spinning',
              lastSpinIndex: incomingServerState.lastSpinIndex,
              spinsRemaining: incomingServerState.spinsRemaining,
              round: incomingServerState.round,
            }
          : null,
      );

      // Match `.wheel.spinning` transition duration in Wheel.css (3.2s).
      setTimeout(() => {
        setState(incomingServerState);
      }, 3200);
    } catch (err) {
      console.error('[FRONTEND ERROR] Spin loop failed:', err);
      setState((prev) => (prev ? { ...prev, phase: 'ready_to_spin' } : null));
    }
  }, [state]);

  // 3. Action: Select Category Index (Player's / Opponent's Choice)
  const pickCategory = useCallback(async (categoryIndex: number) => {
    try {
      const res = await fetch('/api/game/select-category', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ categoryIndex }),
      });
      if (!res.ok) throw new Error('Category selection rejected');
      const data = await res.json();
      setState(data);
    } catch (err) {
      console.error('[FRONTEND ERROR] Category selection failed:', err);
    }
  }, []);

  // 4. Action: Activate Matrix Question Coordinates
  const pickQuestion = useCallback(async (categoryIndex: number, rowIndex: number) => {
    try {
      const res = await fetch('/api/game/select-question', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ categoryIndex, rowIndex }),
      });
      if (!res.ok) throw new Error('Question coordinate activation rejected');
      const data = await res.json();
      setState(data);
    } catch (err) {
      console.error('[FRONTEND ERROR] Question selection failed:', err);
    }
  }, []);

  // 5. Action: Evaluate Option Index Selection
  const submitAnswer = useCallback(async (selectedOption: number) => {
    try {
      const res = await fetch('/api/game/answer', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ selectedOption }),
      });
      if (!res.ok) throw new Error('Answer processing failed');
      const data = await res.json();
      setState(data);
    } catch (err) {
      console.error('[FRONTEND ERROR] Answer verification failed:', err);
    }
  }, []);

  // 6. Action: Redeem / Decline Free Spin Tokens
  const respondToken = useCallback(async (useToken: boolean) => {
    try {
      const res = await fetch('/api/game/respond-token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ useToken }),
      });
      if (!res.ok) throw new Error('Token verification failed');
      const data = await res.json();
      setState(data);
    } catch (err) {
      console.error('[FRONTEND ERROR] Token prompt response failure:', err);
    }
  }, []);

  // 7. Action: Advance across structural round boundaries
  const continueRound = useCallback(async () => {
    try {
      const res = await fetch('/api/game/continue-round', { method: 'POST' });
      if (!res.ok) throw new Error('Round boundary transition failed');
      const data = await res.json();
      setState(data);
    } catch (err) {
      console.error('[FRONTEND ERROR] Advancement confirmation failed:', err);
    }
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