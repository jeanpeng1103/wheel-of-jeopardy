import './TokenPrompt.css';

interface TokenPromptProps {
  message: string;
  onUseToken: () => void;
  onDecline: () => void;
}

export function TokenPrompt({ message, onUseToken, onDecline }: TokenPromptProps) {
  return (
    <div className="modal-overlay">
      <div className="token-prompt">
        <p>{message}</p>
        <div className="token-actions">
          <button className="btn-yes" onClick={onUseToken}>Use Free Spin Token</button>
          <button className="btn-no" onClick={onDecline}>Lose Turn</button>
        </div>
      </div>
    </div>
  );
}
