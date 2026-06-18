import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api';
import './SetupPage.css';

export function SetupPage() {
  const navigate = useNavigate();
  const [names, setNames] = useState(['Player 1', 'Player 2']);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const updateName = (index: number, value: string) => {
    setNames((prev) => prev.map((n, i) => (i === index ? value : n)));
  };

  const addPlayer = () => {
    if (names.length < 4) {
      setNames((prev) => [...prev, `Player ${prev.length + 1}`]);
    }
  };

  const removePlayer = () => {
    if (names.length > 2) {
      setNames((prev) => prev.slice(0, -1));
    }
  };

  const startGame = async () => {
    const validNames = names.map((n) => n.trim()).filter(Boolean);
    if (validNames.length < 2) {
      setError('Enter at least 2 player names.');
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
        JSON.stringify({ playerNames: validNames, categories, questions }),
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
          <button onClick={removePlayer} disabled={names.length <= 2}>Remove Player</button>
          <button onClick={addPlayer} disabled={names.length >= 4}>Add Player</button>
        </div>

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
