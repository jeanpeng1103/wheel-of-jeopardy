import { useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnnouncerBar } from '../components/AnnouncerBar';
import { Board } from '../components/Board';
import { GameOverModal } from '../components/GameOverModal';
import { QuestionModal } from '../components/QuestionModal';
import { RoundEndModal } from '../components/RoundEndModal';
import { Scoreboard } from '../components/Scoreboard';
import { TokenPrompt } from '../components/TokenPrompt';
import { Wheel } from '../components/Wheel';
import { useGameEngine } from '../hooks/useGameEngine';
import { resolveSpinsPerRound, type ApiCategory, type ApiQuestion, type SpinMode } from '../game/types';
import './PlayPage.css';

export function PlayPage() {
  const navigate = useNavigate();
  const { state, startGame, spin, pickCategory, pickQuestion, submitAnswer, respondToken, continueRound } =
    useGameEngine();

  const initialized = useRef(false);

  useEffect(() => {
    if (initialized.current) return;
    initialized.current = true;
    const raw = sessionStorage.getItem('woj-setup');
    if (!raw) {
      navigate('/');
      return;
    }
    const parsed = JSON.parse(raw) as {
      playerNames: string[];
      categories: ApiCategory[];
      questions: ApiQuestion[];
      spins?: number;
      spinMode?: SpinMode;
    };
    const { spinMode, spinsPerRound } = resolveSpinsPerRound(parsed.spins, parsed.spinMode);
    const spins = spinMode === 'total' ? spinsPerRound * 2 : spinsPerRound;
    startGame(parsed.playerNames, spins, spinMode);
  }, [startGame, navigate]);

  if (!state) {
    return <div className="loading">Initializing game engine...</div>;
  }

  // Safely look up targeted cell details for modals
  const activeCell = state.activeCell
    ? state.board[state.activeCell.categoryIndex]?.[state.activeCell.rowIndex]
    : undefined;
  const activeQuestion = activeCell?.question;
  const activePoints = activeQuestion ? activeQuestion.basePointValue * (state.round === 2 ? 2 : 1) : 0;

  const canSpin = state.phase === 'ready_to_spin' && state.spinsRemaining > 0;

  return (
    <div className="play-page">
      <header className="play-header">
        <h1>Wheel of Jeopardy</h1>
        <button onClick={() => navigate('/')}>Exit</button>
      </header>

      <Scoreboard state={state} />

      <div className="play-main">
        <div className="play-wheel-section">
          <Wheel
            sectors={state.wheelSectors}
            spinning={state.phase === 'spinning'}
            lastSpinIndex={state.lastSpinIndex}
            onSpin={spin}
            canSpin={canSpin}
          />
        </div>
        <div className="play-announcer-section">
          <AnnouncerBar message={state.message} />
        </div>
      </div>

      <Board state={state} onSelectCategory={pickCategory} onSelectQuestion={pickQuestion} />

      {activeQuestion && (
        <QuestionModal question={activeQuestion} points={activePoints} onAnswer={submitAnswer} />
      )}

      {state.phase === 'token_prompt' && (
        <TokenPrompt
          message={state.message}
          onUseToken={() => respondToken(true)}
          onDecline={() => respondToken(false)}
        />
      )}

      {state.phase === 'round_end' && (
        <RoundEndModal
          players={state.players}
          round={state.round}
          onContinue={continueRound}
          onExit={() => navigate('/')}
        />
      )}

      {state.phase === 'game_over' && (
        <GameOverModal
          players={state.players}
          onNewGame={() => navigate('/')}
          onExit={() => navigate('/')}
        />
      )}
    </div>
  );
}