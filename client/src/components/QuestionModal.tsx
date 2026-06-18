import type { BoardQuestion } from '../game/types';
import './QuestionModal.css';

interface QuestionModalProps {
  question: BoardQuestion;
  points: number;
  onAnswer: (optionIndex: number) => void;
}

export function QuestionModal({ question, points, onAnswer }: QuestionModalProps) {
  return (
    <div className="modal-overlay">
      <div className="question-modal">
        <div className="question-points">{points} points</div>
        <h2 className="question-prompt">{question.prompt}</h2>
        <div className="question-options">
          {question.options.map((option, i) => (
            <button key={i} className="question-option" onClick={() => onAnswer(i)}>
              {String.fromCharCode(65 + i)}. {option}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
