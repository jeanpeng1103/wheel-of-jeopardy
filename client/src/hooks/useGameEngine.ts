import { useCallback, useState } from 'react';
import type { ApiCategory, ApiQuestion, GameState } from '../game/types';

export function useGameEngine() {
  const [state, setState] = useState<GameState | null>(null);

  // 1. Initializer: Setup game room context on the backend
  const startGame = useCallback(
    async (playerNames: string[], _categories?: ApiCategory[], _questions?: ApiQuestion[]) => {
      try {
        const res = await fetch('/api/game/start', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ playerNames }),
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

  // 2. Action: Spin Wheel (with frontend CSS rotation delay match)
// client/src/hooks/useGameEngine.ts

const spin = useCallback(async () => {
  if (!state || state.phase !== 'ready_to_spin') return;

  // 1. Instantly trigger the visual CSS wheel spinning class animation locally
  setState((prev) => (prev ? { ...prev, phase: 'spinning' } : null));

  try {
    // 2. Fetch the target landing sector from the server right away
    const res = await fetch('/api/game/spin', { method: 'POST' });
    if (!res.ok) throw new Error('Spin action rejected by server');
    const incomingServerState = await res.json();

    // 3. Keep the visual spinning animation active on screen until it finishes rotating.
    // We update ONLY the target index immediately so the wheel knows which angle to slow down on,
    // but we wait 2200ms before committing the rest of the game rule changes.
    setState((prev) => prev ? { 
      ...prev, 
      phase: 'spinning',
      lastSpinIndex: incomingServerState.lastSpinIndex 
    } : null);

    // 4. Wait exactly 3.2 seconds for the CSS animation transition timeline to finalize
    // (must match the `.wheel.spinning` transition duration in Wheel.css)
    setTimeout(() => {
      setState(incomingServerState);
    }, 3200);

  } catch (err) {
    console.error('[FRONTEND ERROR] Spin loop failed:', err);
    // Rollback to prevent game lock up if network drops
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