import type { GameState } from '../game/types';
import './Scoreboard.css';

interface ScoreboardProps {
  state: GameState;
}

export function Scoreboard({ state }: ScoreboardProps) {
  const { players, currentPlayerIndex, round, spinsRemaining } = state;

  return (
    <div className="scoreboard">
      <div className="scoreboard-meta">
        <span className="round-badge">Round {round}</span>
        <span className="spins-badge">Spins remaining: {spinsRemaining} (this round)</span>
      </div>
      <div className="scoreboard-players">
        {players.map((player, i) => (
          <div
            key={player.name}
            className={`scoreboard-player ${i === currentPlayerIndex ? 'active' : ''}`}
          >
            <span className="player-name">{player.name}</span>
            <span className="player-score">{player.roundScore}</span>
            {player.freeSpinTokens > 0 && (
              <span className="player-tokens" title="Free spin tokens">
                🎟 {player.freeSpinTokens}
              </span>
            )}
            <span className="player-total">Total: {player.totalScore + player.roundScore}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
