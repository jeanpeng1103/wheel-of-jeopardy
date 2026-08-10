import { useRef } from 'react';
import type { BoardQuestion } from '../game/types';
import './QuestionModal.css';

interface QuestionModalProps {
  question: BoardQuestion;
  points: number;
  onAnswer: (optionIndex: number) => void;
}

function QuestionMedia({ mediaType, mediaUrl }: { mediaType: 'image' | 'video'; mediaUrl: string }) {
  const videoRef = useRef<HTMLVideoElement>(null);

  if (mediaType === 'image') {
    return (
      <div className="question-media">
        <img src={mediaUrl} alt="Question visual" />
      </div>
    );
  }

  return (
    <div className="question-media">
      <video ref={videoRef} src={mediaUrl} controls />
      <button
        type="button"
        className="question-media-replay"
        onClick={() => {
          const video = videoRef.current;
          if (!video) return;
          video.currentTime = 0;
          video.play();
        }}
      >
        ↺ Replay
      </button>
    </div>
  );
}

export function QuestionModal({ question, points, onAnswer }: QuestionModalProps) {
  return (
    <div className="modal-overlay">
      <div className="question-modal">
        <div className="question-points">{points} points</div>
        {question.mediaType && question.mediaUrl && (
          <QuestionMedia mediaType={question.mediaType} mediaUrl={question.mediaUrl} />
        )}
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
