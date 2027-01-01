import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useUser } from '../App.jsx';
import { cfg } from '../config';

export default function SplashScreen() {
  const navigate = useNavigate();
  const [showLogo, setShowLogo] = useState(false);
  const [showText, setShowText] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Brief logo show, then transition
    const timeout = setTimeout(() => {
      setShowLogo(true);
    }, 500);
    const textTimeout = setTimeout(() => {
      setShowText(true);
      setLoading(false);
    }, 1800);

    return () => {
      clearTimeout(timeout);
      clearTimeout(textTimeout);
    };
  }, []);

  if (loading) return null;

  return (
    <div className="min-h-screen flex items-center justify-center bg-[var(--bg)] text-[var(--text)]">
      {showLogo && (
        <div className="text-center mb-12">
          <div className="inline-block animate-bounce">
            <svg className="w-16 h-16 mx-auto text-[var(--haunter)] mb-3" viewBox="0 0 24 24" fill="currentColor">
              <path d="M20.7 15.1A8.4 8.4 0 0 1 8.9 3.3 8.5 8.5 0 1 0 20.7 15.1Z"/>
            </svg>
          </div>
          <h1 className="text-3xl font-bold tracking-tight text-[var(--text)]">HAUNTERS</h1>
        </div>
      )}
      {showText && (
        <div className="text-center">
          <p className="text-lg text-[var(--muted)] mb-4">HUNT OR SURVIVE</p>
          <p className="text-xl font-medium" style={{ color: 'var(--civilian)'}}>Real-world multiplayer survival</p>
          <div className="mt-8">
            <button
              onClick={() => navigate('/dashboard')}
              className="btn-primary text-lg px-8 py-3"
              style={{ borderRadius: 'var(--radius-lg)' }}
            >
              Play Now
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
