import type { Player } from '../game/types';
import './RoundEndModal.css';

interface RoundEndModalProps {
  players: Player[];
  round: number;
  onContinue: () => void;
  onExit: () => void;
}

export function RoundEndModal({ players, round, onContinue, onExit }: RoundEndModalProps) {
  return (
    <div className="modal-overlay">
      <div className="round-end-modal">
        <h2>Round {round} Complete!</h2>
        <table className="round-scores">
          <thead>
            <tr>
              <th>Player</th>
              <th>Round Score</th>
            </tr>
          </thead>
          <tbody>
            {players.map((p) => (
              <tr key={p.name}>
                <td>{p.name}</td>
                <td>{p.roundScore}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="round-end-note">Round 2 point values are doubled!</p>
        <div className="round-end-actions">
          <button className="continue-btn" onClick={onContinue}>Continue to Round 2</button>
          <button className="exit-btn" onClick={onExit}>Exit</button>
        </div>
      </div>
    </div>
  );
}
