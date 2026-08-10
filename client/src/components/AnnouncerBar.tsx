import { useEffect, useRef, useState } from 'react';
import './AnnouncerBar.css';

interface AnnouncerBarProps {
  message: string;
}

const VOICE_PREF_KEY = 'woj-voice-enabled';

// Deep, dramatic-leaning system voices, checked in priority order — no cloned/celebrity voices.
const PREFERRED_VOICE_NAMES = ['Daniel', 'Fred', 'Alex', 'Microsoft David', 'Google UK English Male'];

function pickAnnouncerVoice(voices: SpeechSynthesisVoice[]): SpeechSynthesisVoice | undefined {
  for (const name of PREFERRED_VOICE_NAMES) {
    const match = voices.find((v) => v.name.includes(name));
    if (match) return match;
  }
  return (
    voices.find((v) => v.lang.startsWith('en') && /male/i.test(v.name)) ??
    voices.find((v) => v.lang.startsWith('en'))
  );
}

export function AnnouncerBar({ message }: AnnouncerBarProps) {
  const [voiceEnabled, setVoiceEnabled] = useState(
    () => typeof window !== 'undefined' && localStorage.getItem(VOICE_PREF_KEY) !== 'false',
  );
  const voicesRef = useRef<SpeechSynthesisVoice[]>([]);
  const lastSpokenRef = useRef('');

  useEffect(() => {
    if (!('speechSynthesis' in window)) return;
    const loadVoices = () => {
      voicesRef.current = window.speechSynthesis.getVoices();
    };
    loadVoices();
    window.speechSynthesis.addEventListener('voiceschanged', loadVoices);
    return () => window.speechSynthesis.removeEventListener('voiceschanged', loadVoices);
  }, []);

  useEffect(() => {
    if (!voiceEnabled || !message || message === lastSpokenRef.current) return;
    if (!('speechSynthesis' in window)) return;
    lastSpokenRef.current = message;

    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(message);
    const voice = pickAnnouncerVoice(voicesRef.current);
    if (voice) utterance.voice = voice;
    utterance.pitch = 0.65;
    utterance.rate = 0.95;
    window.speechSynthesis.speak(utterance);
  }, [message, voiceEnabled]);

  const toggleVoice = () => {
    setVoiceEnabled((prev) => {
      const next = !prev;
      localStorage.setItem(VOICE_PREF_KEY, String(next));
      if (!next && 'speechSynthesis' in window) window.speechSynthesis.cancel();
      return next;
    });
  };

  return (
    <div className="announcer-bar">
      <div className="announcer-heading">
        <span className="announcer-label">Announcer</span>
        <button
          type="button"
          className="announcer-voice-toggle"
          onClick={toggleVoice}
          aria-pressed={voiceEnabled}
          title={voiceEnabled ? 'Mute announcer voice' : 'Enable announcer voice'}
        >
          {voiceEnabled ? '🔊 Voice On' : '🔇 Voice Off'}
        </button>
      </div>
      <p className="announcer-message">{message}</p>
    </div>
  );
}
