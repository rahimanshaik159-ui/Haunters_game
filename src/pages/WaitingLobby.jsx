import { useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useUser } from '../App.jsx';
import { cfg } from '../config';
import { db, fs } from '../services/firebase';
import { doc, onValue, setDoc, remove } from 'firebase/firestore';
import { AvatarMarker } from '../components/AvatarMarker';
import { avatarDataUrl } from '../services/avatar';

export default function WaitingLobby() {
  const { id } = useParams();
  const u = useUser();
  const navigate = useNavigate();
  const [g, setG] = useState(undefined);
  const [msg, setMsg] = useState('');
  const [host, setHost] = useState(false);
  const [ready, setReady] = useState(false);
  const [players, setPlayers] = useState([]);
  const [loading, setLoading] = useState(true);

  // Load game state
  useEffect(() => {
    if (!id) return;
    const gameRef = ref(db, `games/${id}`);
    const metaRef = ref(db, `games/${id}/meta`);
    const playersRef = ref(db, `games/${id}/players`);

    const stopMeta = onValue(metaRef, snap => {
      const meta = snap.val();
      if (!meta) return;
      setG(prev => {
        if (!prev) return { meta, players: {} };
        const p = prev.players || {};
        const me = meta.players?.[u?.uid];
        return { ...prev, meta, me };
      });
    });

    const stopPlayers = onValue(playersRef, snap => {
      const players = snap.val() || {};
      setPlayers(Object.entries(players).map(([k, p]) => ({
        key: k,
        ...p,
        isHost: k === meta?.host,
        ready: p.ready,
        avatar: p.avatar,
        role: p.role,
        alive: p.alive,
      })));
    });

    return () => { stopMeta(); stopPlayers(); };
  }, [id, u?.uid]);

  useEffect(() => {
    if (g?.meta?.status === 'waiting') {
      setLoading(false);
    }
  }, [g?.meta?.status]);

  // Handle ready toggle
  const toggleReady = async () => {
    if (!g?.meta?.host || !u?.uid) return;
    try {
      await set(ref(db, `games/${id}/players/${u.uid}`), {
        ...g.players[u.uid],
        ready: !g.players[u.uid]?.ready,
      });
    } catch (e) { setM('Failed to update ready state'); }
  };

  // Handle leave
  const leave = async () => {
    if (!id || !u?.uid) return;
    try {
      await remove(ref(db, `games/${id}/players/${u.uid}`));
      await remove(ref(db, `users/${u.uid}/activeGameId`));
      navigate('/dashboard');
    } catch (e) { setM('Failed to leave game'); }
  };

  if (!g?.meta) return null;

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--text)]">
      <nav className="border-b border-[var(--border)] bg-[var(--nav)] px-4 py-3">
        <div className="flex items-center gap-4">
          <h1 className="text-xl font-bold">Waiting Lobby</h1>
          <button className="btn ghost text-sm" onClick={() => navigate('/dashboard')}>Leave</button>
        </div>
      </nav>

      <main className="p-4 md:p-6 max-w-2xl mx-auto">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Game info */}
          <div>
            <h2 className="text-sm font-medium text-[var(--muted)] mb-4">Game Configuration</h2>
            <p className="text-sm text-[var(--muted)] mb-2"><strong>Host:</strong> {g.meta.host ? 'Host' : 'Unknown'}</p>
            <p className="text-sm text-[var(--muted)] mb-2"><strong>Players:</strong> {g.players ? Object.keys(g.players).length : 0} / {g.meta?.max || 8}</p>
            <p className="text-sm text-[var(--muted)] mb-2"><strong>Max Haunters:</strong> {g.meta?.haunters || 1}</p>
            <p className="text-sm text-[var(--muted)]"><strong>Duration:</strong> {g.meta?.duration} min</p>
            <p className="text-sm text-[var(--muted)]"><strong>Shrink every:</strong> {g.meta?.shrinkMin} min</p>
          </div>

          {/* Players */}
          <div>
            <h2 className="text-sm font-medium text-[var(--muted)] mb-4">Players {g.players ? Object.keys(g.players).length : 0}</h2>
            {g.players && g.players.length > 0 && g.players.map((p, i) => (
              <div key={p.key} className="border rounded-md p-3 mb-2 flex items-center gap-3" style={{ borderColor: p.isHost ? 'var(--haunter)' : 'var(--border)' }}>
                <div className="w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0" style={{ background: 'var(--panel-2)', color: 'var(--text)' }}>
                  {p.avatar ? (
                    <img
                      src={avatarDataUrl(p.avatar, 32)}
                      alt={p.name}
                      className="w-8 h-8 rounded-object"
                    />
                  ) : (
                    <div className="flex items-center justify-center text-xs" style={{ color: 'var(--muted)' }}>
                      {p.name ? p.name[0] : '—'}
                    </div>
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-medium truncate">{p.name || 'Player'}</p>
                  <p className="text-xs text-[var(--muted)]">{p.role && p.role === 'haunter' ? 'Haunter' : 'Civilian'}</p>
                </div>
                <div className="flex items-center gap-2">
                  <span className={`btn ${p.ready ? 'btn-success' : 'btn-outline'} text-xs px-2 py-1 rounded">${p.ready ? 'Ready' : 'Not Ready'}</span>}
                  {p.isHost && (
                    <button
                      className="btn ghost text-xs px-2 py-1 rounded"
                      onClick={toggleReady}
                    >
                      Toggle Ready
                    </button>
                  )}
                </div>
              </div>
            ))}
            {!g.players || g.players.length === 0 && (
              <p className="text-sm text-[var(--muted)]">Waiting for players...</p>
            )}
          </div>
        </div>

        {/* Host controls */}
        {g.meta.host === u?.uid && (
          <div className="mt-6 p-4 rounded-md bg-[var(--panel-2)]">
            <h3 className="text-sm font-medium text-[var(--muted)] mb-3">Host Controls</h3>
            <button
              onClick={startGame}
              className="btn-primary w-full mb-3"
              disabled={Object.keys(g.players || {}).length < 2}
            >
              Start Game
            </button>
            <button
              onClick={leave}
              className="btn ghost w-full"
            >
              Leave Game
            </button>
          </div>
        )}
      </main>
    </div>
  );
}

export default WaitingLobby;