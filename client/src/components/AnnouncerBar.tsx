import './AnnouncerBar.css';

interface AnnouncerBarProps {
  message: string;
}

export function AnnouncerBar({ message }: AnnouncerBarProps) {
  return (
    <div className="announcer-bar">
      <span className="announcer-label">Announcer</span>
      <p className="announcer-message">{message}</p>
    </div>
  );
}
