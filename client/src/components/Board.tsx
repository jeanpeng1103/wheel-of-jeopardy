import type { GameState } from '../game/types';
import './Board.css';

// Presentational helper to compute point text values based on the active round
function getEffectivePoints(basePointValue: number, round: number): number {
  return basePointValue * (round === 2 ? 2 : 1);
}

interface BoardProps {
  state: GameState;
  onSelectQuestion: (categoryIndex: number, rowIndex: number) => void;
  onSelectCategory: (categoryIndex: number) => void;
}

export function Board({ state, onSelectQuestion, onSelectCategory }: BoardProps) {
  const { board, categories, round, phase, pickMode, pickCategoryIndex } = state;
  const choosingCategory =
    phase === 'pick_question' && (pickMode === 'players_choice' || pickMode === 'opponents_choice') && pickCategoryIndex === undefined;

  return (
    <div className="board">
      <div className="board-header">
        {categories.map((cat, i) => (
          <button
            key={cat.id}
            className={`board-category ${choosingCategory ? 'selectable' : ''}`}
            disabled={!choosingCategory || !board[i].some((c) => !c.answered)}
            onClick={() => onSelectCategory(i)}
          >
            {cat.name}
          </button>
        ))}
      </div>
      <div className="board-grid">
        {board[0].map((_, rowIndex) => (
          <div key={rowIndex} className="board-row">
            {board.map((column, categoryIndex) => {
              const cell = column[rowIndex];
              const points = getEffectivePoints(cell.question.basePointValue, round);
              const canPick =
                phase === 'pick_question' &&
                pickCategoryIndex === categoryIndex &&
                !cell.answered;

              return (
                <button
                  key={`${categoryIndex}-${rowIndex}`}
                  className={`board-cell ${cell.answered ? 'answered' : ''} ${canPick ? 'selectable' : ''}`}
                  disabled={cell.answered || !canPick}
                  onClick={() => onSelectQuestion(categoryIndex, rowIndex)}
                >
                  {cell.answered ? '' : points}
                </button>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}