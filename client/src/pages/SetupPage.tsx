import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api';
import {
  ALLOWED_SPIN_TOTALS,
  resolveSpinsPerRound,
  type AllowedSpinTotal,
  type SpinMode,
} from '../game/types';
import './SetupPage.css';

export function SetupPage() {
  const navigate = useNavigate();
  const [names, setNames] = useState(['Player 1']);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [spins, setSpins] = useState<AllowedSpinTotal>(30);
  const [spinMode, setSpinMode] = useState<SpinMode>('per_round');

  const preview = resolveSpinsPerRound(spins, spinMode);

  const updateName = (index: number, value: string) => {
    setNames((prev) => prev.map((n, i) => (i === index ? value : n)));
  };

  const addPlayer = () => {
    if (names.length < 3) {
      setNames((prev) => [...prev, `Player ${prev.length + 1}`]);
    }
  };

  const removePlayer = () => {
    if (names.length > 1) {
      setNames((prev) => prev.slice(0, -1));
    }
  };

  const startGame = async () => {
    const validNames = names.map((n) => n.trim()).filter(Boolean);
    if (validNames.length < 1) {
      setError('Enter at least 1 player names.');
      return;
    }

    setLoading(true);
    setError('');
    try {
      const categories = await api.getCategories();
      if (categories.length < 6) {
        setError('Need at least 6 categories. Visit Admin to seed or add categories.');
        return;
      }
      const questions = await api.getQuestions();
      sessionStorage.setItem(
        'woj-setup',
        JSON.stringify({ playerNames: validNames, categories, questions, spins, spinMode }),
      );
      navigate('/play');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load game data');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="setup-page">
      <div className="setup-card">
        <h1>Wheel of Jeopardy</h1>
        <p className="setup-subtitle">A fusion of Wheel of Fortune and Jeopardy!</p>

        <div className="player-inputs">
          {names.map((name, i) => (
            <label key={i}>
              Player {i + 1}
              <input
                type="text"
                value={name}
                onChange={(e) => updateName(i, e.target.value)}
                maxLength={20}
              />
            </label>
          ))}
        </div>

        <div className="setup-actions">
          <button onClick={removePlayer} disabled={names.length <= 1}>Remove Player</button>
          <button onClick={addPlayer} disabled={names.length >= 3}>Add Player</button>
        </div>

        <fieldset className="spin-options">
          <legend>Spins</legend>
          <div className="spin-option-row">
            {ALLOWED_SPIN_TOTALS.map((value) => (
              <label key={value} className="spin-choice">
                <input
                  type="radio"
                  name="spins"
                  value={value}
                  checked={spins === value}
                  onChange={() => setSpins(value)}
                />
                {value}
              </label>
            ))}
          </div>
          <div className="spin-option-row">
            <label className="spin-choice">
              <input
                type="radio"
                name="spinMode"
                value="per_round"
                checked={spinMode === 'per_round'}
                onChange={() => setSpinMode('per_round')}
              />
              Per round
            </label>
            <label className="spin-choice">
              <input
                type="radio"
                name="spinMode"
                value="total"
                checked={spinMode === 'total'}
                onChange={() => setSpinMode('total')}
              />
              Total (even split)
            </label>
          </div>
          <p className="spin-preview">
            {spinMode === 'per_round'
              ? `${preview.spinsPerRound} spins in Round 1, ${preview.spinsPerRound} in Round 2 (points doubled in R2). Official Target default is 30 per round.`
              : `${preview.spinsPerRound} spins in Round 1, ${preview.spinsPerRound} in Round 2 (points doubled in R2).`}
          </p>
        </fieldset>

        {error && <p className="setup-error">{error}</p>}

        <button className="start-btn" onClick={startGame} disabled={loading}>
          {loading ? 'Loading…' : 'Start Game'}
        </button>

        <button className="admin-link" onClick={() => navigate('/admin')}>
          Manage Questions (Admin)
        </button>
      </div>
    </div>
  );
}
