import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useUser } from '../App.jsx';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { Input } from '../components/ui/Input';
import { Alert } from '../components/ui/Alert';
import { db } from '../services/firebase';
import { ref, get, set } from 'firebase/database';
import { sha } from '../services/gameplay';

export default function JoinGame() {
  const u = useUser();
  const navigate = useNavigate();
  const [sp] = useSearchParams();
  const [code, setCode] = useState((sp.get('code') || '').toUpperCase());
  const [pw, setPw] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  if (!u) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    const id = code.trim().toUpperCase();

    try {
      const snap = await get(ref(db, `games/${id}/meta`));
      if (!snap.exists()) {
        setError('Game not found. Check the code and try again.');
        setLoading(false);
        return;
      }
      const meta = snap.val();
      if (meta.status !== 'waiting') {
        setError('This game has already started or ended.');
        setLoading(false);
        return;
      }
      if (Date.now() - meta.createdAt > 6 * 3600 * 1000) {
        setError('This game has expired.');
        setLoading(false);
        return;
      }
      if (meta.passHash && meta.passHash !== await sha(pw + id)) {
        setError('Incorrect password.');
        setLoading(false);
        return;
      }

      await set(ref(db, `games/${id}/players/${u.uid}`), {
        name: u.displayName || 'Player',
        ready: false,
        alive: true,
        health: 100,
      });
      await set(ref(db, `users/${u.uid}/activeGameId`), id);
      navigate(`/game/${id}`);
    } catch (err) {
      setError(err.message || 'Failed to join game');
    }
  };

  return (
    <div className="min-h-screen min-h-[100dvh] bg-[var(--bg-page)] text-[var(--fg-primary)] flex items-center justify-center px-4 py-12">
      {/* Background atmosphere */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-1/4 left-1/4 w-[400px] h-[400px] bg-[var(--haunter)]/5 rounded-full blur-[150px] animate-pulse-glow-haunter" />
        <div className="absolute bottom-1/4 right-1/4 w-[400px] h-[400px] bg-[var(--civilian)]/5 rounded-full blur-[150px] animate-pulse-glow" />
      </div>

      <div className="relative z-10 container mx-auto px-4">
        <Card variant="elevated" padding="xl" style={{ maxWidth: '420px', width: '100%' }}>
          <div className="text-center mb-8">
            <h1 className="text-3xl font-extrabold tracking-tight mb-2">Join Game</h1>
            <p className="text-[var(--fg-muted)]">Enter the game code to join a match</p>
          </div>

          <form onSubmit={(e) => { e.preventDefault(); handleSubmit(e); }} className="space-y-4">
            <Input
              label="Game Code"
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              maxLength={5}
              placeholder="HN7K3"
              required
              autoFocus
              style={{ textTransform: 'uppercase' }}
            />
            <Input
              label="Password (if private)"
              type="password"
              value={pw}
              onChange={(e) => setPw(e.target.value)}
              placeholder="Optional"
            />
            <Button type="submit" variant="primary" className="w-full py-3" loading={loading} disabled={loading}>
              Join Game
            </Button>
          </form>

          <div className="mt-6 text-center">
            <Link to="/dashboard" className="text-sm text-[var(--civilian)] hover:text-[var(--health)] underline">
              Back to Dashboard
            </Link>
          </div>
        </Card>
      </div>
    </div>
  );
}

export default JoinGame;