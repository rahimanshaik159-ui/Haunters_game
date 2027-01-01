import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useUser } from '../App.jsx';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { Avatar } from '../components/ui/Avatar';
import { StatusChip } from '../components/ui/StatusChip';
import { db } from '../services/firebase';
import { ref, onValue, update, remove, set } from 'firebase/database';
import { cfg } from '../config';

export default function WaitingLobby() {
  const { id } = useParams();
  const u = useUser();
  const navigate = useNavigate();
  const [g, setG] = useState(null);
  const [msg, setMsg] = useState('');
  const [host, setHost] = useState(false);
  const [ready, setReady] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const gameRef = ref(db, `games/${id}`);
    const unsub = onValue(gameRef, snap => {
      const game = snap.val();
      if (!game) {
        setG(null);
        setLoading(false);
        return;
      }
      setG(game);
      setLoading(false);
      const me = game.players?.[u.uid];
      if (me) {
        setHost(game.meta?.host === u.uid);
        setReady(me.ready || false);
      }
    });
    return () => unsub();
  }, [id]);

  if (loading) return <div className="min-h-screen min-h-[100dvh] flex items-center justify-center"><div className="animate-spin w-8 h-8 border-2 border-[var(--civilian)] border-t-transparent rounded-full" /></div>;
  if (!g || !g.meta) return <div className="min-h-screen min-h-[100dvh] flex items-center justify-center"><p className="text-[var(--fg-muted)]">Game not found.</p></div>;
  if (!g.players?.[u.uid]) return <div className="min-h-screen min-h-[100dvh] flex items-center justify-center"><Link to="/dashboard" className="btn ghost">Back to Dashboard</Link></div>;

  const m = g.meta;
  const ps = Object.entries(g.players || {});
  const link = `${cfg.siteUrl}${import.meta.env.BASE_URL.replace(/\/$/,'')}/join?code=${id}`;

  const start = async () => {
    if (ps.length < 2) return setMsg('Need at least 2 players.');
    if (m.haunters >= ps.length) return setMsg('Too many haunters for this player count.');

    const ids = ps.map(([k]) => k).sort(() => Math.random() - 0.5);
    const updates = {};
    ids.forEach((k, i) => {
      updates[`games/${id}/players/${k}/role`] = i < m.haunters ? 'haunter' : 'civilian';
      updates[`games/${id}/players/${k}/health`] = 100;
      updates[`games/${id}/players/${k}/alive`] = true;
    });
    updates[`games/${id}/meta/status`] = 'playing';
    updates[`games/${id}/meta/startedAt`] = Date.now();
    updates[`lobby/${id}/open`] = false;

    try {
      await update(ref(db), updates);
    } catch (err) {
      setMsg('Failed to start game. Please try again.');
    }
  };

  const cancel = async () => {
    if (!window.confirm('Are you sure you want to cancel this game?')) return;
    try {
      await update(ref(db, `games/${id}/meta`), { status: 'cancelled', endedAt: Date.now() });
      if (m.pub) await remove(ref(db, `lobby/${id}`));
      navigate('/dashboard');
    } catch (err) {
      setMsg('Could not cancel game.');
    }
  };

  const leave = async () => {
    try {
      await remove(ref(db, `games/${id}/players/${u.uid}`));
      await remove(ref(db, `users/${u.uid}/activeGameId`));
      navigate('/dashboard');
    } catch (err) {
      setMsg('Could not leave game.');
    }
  };

  return (
    <div className="min-h-screen min-h-[100dvh] bg-[var(--bg-page)] text-[var(--fg-primary)]">
      <nav className="border-b border-[var(--border-primary)] bg-[var(--panel)] px-4 py-3">
        <div className="flex items-center justify-between">
          <h1 className="text-xl font-bold">Waiting Lobby</h1>
          <Link to="/dashboard" className="btn ghost text-sm">Leave</Link>
        </div>
      </nav>

      <main className="p-4 md:p-6 max-w-2xl mx-auto">
        <h1 className="text-2xl font-bold tracking-tight text-[var(--fg-primary)] mb-2">{m.name}</h1>
        <div className="mb-4">
          <code className="bg-[var(--panel-2)] px-3 py-1 rounded-lg text-[var(--haunter)] font-mono text-lg">{id}</code>
        </div>

        <Card variant="default" padding="lg" className="mb-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-medium text-[var(--fg-muted)]">Game Settings</h3>
            <StatusChip variant={m.pub ? 'civilian' : 'haunter'}>
              {m.pub ? 'Public' : 'Private'}
            </StatusChip>
          </div>
          <div className="grid grid-cols-2 gap-3 text-sm text-[var(--fg-muted)]">
            <div><strong>Radius:</strong> {m.radius} m</div>
            <div><strong>Duration:</strong> {m.duration} min</div>
            <div><strong>Shrink every:</strong> {m.shrinkMin} min</div>
            <div><strong>Haunters:</strong> {m.haunters}</div>
            <div><strong>Max players:</strong> {m.max}</div>
          </div>
        </Card>

        <Card variant="default" padding="lg" className="mb-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-medium text-[var(--fg-muted)]">Players {ps.length}/{m.max}</h3>
            <div className="flex items-center gap-2">
              <StatusChip variant="haunter" size="sm" dot>Haunter</StatusChip>
              <StatusChip variant="civilian" size="sm" dot>Civilian</StatusChip>
            </div>
          </div>
          {ps.map(([k, p]) => (
            <div key={k} className="flex items-center justify-between py-2 border-b border-[var(--border-primary)] last:border-0">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-full bg-[var(--panel-2)] flex items-center justify-center text-sm font-medium" style={{ border: `2px solid ${p.role === 'haunter' ? 'var(--haunter)' : 'var(--civilian)'}` }}>
                  {p.name?.charAt(0) || '?'}
                </div>
                <div>
                  <p className="font-medium">{p.name || 'Player'}</p>
                  <p className="text-xs text-[var(--fg-muted)]">
                    <StatusChip variant={p.role === 'haunter' ? 'haunter' : 'civilian'} size="xs">{p.role}</StatusChip>
                    {' '}
                    <StatusChip variant={p.ready ? 'success' : 'ghost'} size="xs">{p.ready ? 'Ready' : 'Not ready'}</StatusChip>
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                {k === m.host && <StatusChip variant="haunter" size="xs">Host</StatusChip>}
                {p.ready && <StatusChip variant="success" size="xs">Ready</StatusChip>}
              </div>
            </div>
          ))}
        </Card>

        {msg && <div className="mb-4 p-3 rounded-lg bg-[var(--alert-bg)] text-[var(--alert-text)] text-sm">{msg}</div>}

        <div className="flex flex-col sm:flex-row gap-3">
          {!host && (
            <Button variant={ready ? 'ghost' : 'primary'} className="flex-1" onClick={() => setReady(!ready)}>
              {ready ? 'Unready' : 'Ready'}
            </Button>
          )}
          {host && (
            <>
              <Button variant="primary" onClick={start} disabled={ps.length < 2 || m.haunters >= ps.length} className="flex-1">
                Start Game
              </Button>
              <Button variant="ghost" onClick={cancel} className="flex-1">
                Cancel
              </Button>
            </>
          )}
          {!host && (
            <Button variant="danger" onClick={leave} className="flex-1">
              Leave Game
            </Button>
          )}
        </div>
      </main>
    </div>
  );
}

export default WaitingLobby;