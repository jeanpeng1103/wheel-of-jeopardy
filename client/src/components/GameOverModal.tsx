import type { Player } from '../game/types';
import './GameOverModal.css';

interface GameOverModalProps {
  players: Player[];
  onNewGame: () => void;
  onExit: () => void;
}

export function GameOverModal({ players, onNewGame, onExit }: GameOverModalProps) {
  // Sort descending by total score to find the leading player locally
  const sorted = [...players].sort((a, b) => b.totalScore - a.totalScore);
  const winner = sorted[0] || { name: 'No one', totalScore: 0 };

  return (
    <div className="modal-overlay">
      <div className="game-over-modal">
        <h2>Game Over!</h2>
        <p className="winner-text">{winner.name} wins with {winner.totalScore} points!</p>
        <table className="final-scores">
          <thead>
            <tr>
              <th>Player</th>
              <th>Round 1</th>
              <th>Round 2</th>
              <th>Total</th>
            </tr>
          </thead>
          <tbody>
            {sorted.map((p) => (
              <tr key={p.name}>
                <td>{p.name}</td>
                <td>{p.round1Score}</td>
                <td>{p.round2Score}</td>
                <td>{p.totalScore}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className="game-over-actions">
          <button className="new-game-btn" onClick={onNewGame}>New Game</button>
          <button className="exit-btn" onClick={onExit}>Exit</button>
        </div>
      </div>
    </div>
  );
}