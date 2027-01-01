import { useEffect, useRef, useState } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import { useUser } from '../App.jsx';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { Avatar } from '../components/ui/Avatar';
import { Badge } from '../components/ui/Badge';
import { ProgressBar } from '../components/ui/ProgressBar';
import { db, fs } from '../services/firebase';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { ref, onValue } from 'firebase/database';
import { cfg } from '../config';
import { avatarDataUrl } from '../services/avatar';
import { fmt, elapsed, zoneAt } from '../services/gameplay';

export default function MatchResults() {
  const { id } = useParams();
  const u = useUser();
  const navigate = useNavigate();
  const [g, setG] = useState(undefined);
  const [me, setMe] = useState(undefined);
  const [done, setDone] = useState(false);

  useEffect(() => {
    const gameRef = ref(db, `games/${id}`);
    const unsub = onValue(gameRef, snap => {
      const game = snap.val();
      if (!game) return;
      setG(game);
    });
    return () => unsub();
  }, [id]);

  useEffect(() => {
    if (!g || !g.players?.[u?.uid]) return;
    const player = g.players[u.uid];
    setMe(player);
  }, [g, u?.uid]);

  useEffect(() => {
    if (done.current || !fs || !m?.winner) return;
    done.current = true;
    const key = 'match_' + id;
    if (localStorage.getItem(key)) return;
    localStorage.setItem(key, '1');

    const won = m.winner === 'civilians' ? me.role === 'civilian' && me.alive : m.winner === 'haunters' && me.role === 'haunter';
    const mins = Math.round(((m.endedAt || Date.now()) - (m.startedAt || Date.now())) / 60000);

    setDoc(doc(fs, 'profiles', u.uid), {
      games: increment(1),
      wins: increment(won ? 1 : 0),
      xp: increment(50 + (won ? 100 : 0) + mins),
    }, { merge: true }).catch(() => {});
  }, [g?.meta?.winner, g?.meta, me]);

  if (!g || !g.meta) return <div className="min-h-screen min-h-[100dvh] flex items-center justify-center"><p className="text-[var(--fg-muted)]">Match not found.</p></div>;
  if (!me) return <div className="min-h-screen min-h-[100dvh] flex items-center justify-center"><Link to="/dashboard" className="btn ghost">Back to Lobby</Link></div>;

  const m = g.meta;
  const won = m.winner === 'civilians' ? me.role === 'civilian' && me.alive : m.winner === 'haunters' && me.role === 'haunter';
  const mins = Math.round(((m.endedAt || Date.now()) - (m.startedAt || Date.now())) / 60000);

  return (
    <div className="min-h-screen min-h-[100dvh] bg-[var(--bg-page)] text-[var(--fg-primary)]">
      <nav className="border-b border-[var(--border-primary)] bg-[var(--panel)] px-4 py-3">
        <div className="flex items-center justify-between">
          <h1 className="text-xl font-bold">Match Results</h1>
          <Link to="/dashboard" className="btn ghost text-sm">Lobby</Link>
        </div>
      </nav>

      <main className="p-4 md:p-6 max-w-2xl mx-auto">
        <Card variant={won ? 'success' : 'danger'} padding="xl" className="text-center mb-6">
          <h1 className="text-4xl font-extrabold mb-4" style={{ color: won ? 'var(--health)' : 'var(--danger)' }}>
            {won ? 'VICTORY! 🏆' : 'DEFEAT 💀'}
          </h1>
          <p className="text-xl text-[var(--fg-muted)] mb-2">
            {m.winner ? `${m.winner.toUpperCase()} WIN` : 'Game Cancelled'}
          </p>
          <p className="text-lg">You were a <strong>{me.role}</strong> — {won ? 'victory!' : 'defeat'}</p>
          <p className="text-[var(--fg-muted)] mt-4">Match length: {mins} min · XP earned: {50 + (won ? 100 : 0) + mins}</p>
        </Card>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
          <Card variant="elevated" padding="lg">
            <h3 className="text-sm font-medium text-[var(--fg-muted)] mb-4">Your Performance</h3>
            <div className="space-y-4">
              <div className="flex justify-between items-center">
                <span className="text-[var(--fg-muted)]">Role</span>
                <Badge variant={me.role === 'haunter' ? 'haunter' : 'civilian'}>{me.role}</Badge>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-[var(--fg-muted)]">Status</span>
                <Badge variant={me.alive ? 'success' : 'danger'}>
                  {me.alive ? 'Survived' : 'Eliminated'}
                </Badge>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-[var(--fg-muted)]">Health</span>
                <ProgressBar value={me.health ?? 100} max={100} variant={me.alive ? 'health' : 'danger'} size="lg" showLabel />
              </div>
              <div className="flex justify-between items-center">
                <span className="text-[var(--fg-muted)]">Match Duration</span>
                <span className="font-bold">{mins} minutes</span>
              </div>
            </div>
          </Card>

          <Card variant="elevated" padding="lg">
            <h3 className="text-sm font-medium text-[var(--fg-muted)] mb-4">Match Details</h3>
            <div className="space-y-3 text-sm">
              <div className="flex justify-between"><span className="text-[var(--fg-muted)]">Map Radius</span><span className="font-medium">{m.radius} m</span></div>
              <div className="flex justify-between"><span className="text-[var(--fg-muted)]">Duration</span><span className="font-medium">{m.duration} min</span></div>
              <div className="flex justify-between"><span className="text-[var(--fg-muted)]">Shrink Interval</span><span className="font-medium">{m.shrinkMin} min</span></div>
              <div className="flex justify-between"><span className="text-[var(--fg-muted)]">Haunters</span><span className="font-medium">{m.haunters}</span></div>
              <div className="flex justify-between"><span className="text-[var(--fg-muted)]">Max Players</span><span className="font-medium">{m.max}</span></div>
            </div>
          </Card>
        </div>

        <Card variant="elevated" padding="lg" className="mb-6">
          <h3 className="text-sm font-medium text-[var(--fg-muted)] mb-4">Final Positions</h3>
          <div className="space-y-2">
            {Object.entries(g.players || {})
              .filter(([, p]) => p.alive)
              .sort(([, a], [, b]) => (a.role === 'civilian' ? 0 : 1) - (b.role === 'civilian' ? 0 : 1))
              .map(([k, p]) => (
                <div key={k} className="flex items-center justify-between py-2 border-b border-[var(--border-primary)] last:border-0">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-[var(--panel-2)] flex items-center justify-center text-sm font-medium" style={{ border: `2px solid ${p.role === 'haunter' ? 'var(--haunter)' : 'var(--civilian)'}` }}>
                      {p.name ? p.name[0] : '?'}
                    </div>
                    <div>
                      <p className="font-medium">{p.name || 'Player'}</p>
                      <p className="text-xs text-[var(--fg-muted)]">
                        {p.role === 'haunter' ? 'Haunter' : 'Civilian'} · {p.alive ? 'Survived' : 'Eliminated'}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <Badge variant={p.role === 'haunter' ? 'haunter' : 'civilian'} size="sm">{p.role}</Badge>
                    <Badge variant={p.alive ? 'success' : 'danger'} size="sm">{p.alive ? 'Survived' : 'Eliminated'}</Badge>
                  </div>
                </div>
              ))}
          </Card>

        <div className="flex gap-3 mt-6">
          <Link to="/dashboard">
            <Button variant="ghost" className="flex-1">Return to Lobby</Button>
          </Link>
          <Link to="/create">
            <Button variant="primary" className="flex-1">Play Again</Button>
          </Link>
        </div>
      </main>
    </div>
  );
}

export default MatchResults;