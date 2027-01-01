import { useEffect, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useUser } from '../App.jsx';
import { cfg } from '../config';
import { avatarDataUrl } from '../services/avatar';
import { db, fs } from '../services/firebase';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { query, ref, onValue, limitToLast, get, remove } from 'firebase/database';
import { notification } from 'antd';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { Avatar } from '../components/ui/Avatar';
import { Badge } from '../components/ui/Badge';
import { StatusChip } from '../components/ui/StatusChip';

export default function Dashboard() {
  const u = useUser();
  const navigate = useNavigate();
  const [avatar, setAvatar] = useState(null);
  const [g, setG] = useState([]);
  const [active, setActive] = useState({ loading: true, game: null, message: '' });
  const [returning, setReturning] = useState(false);
  const [avatarLoaded, setAvatarLoaded] = useState(false);

  // Load avatar from profile
  useEffect(() => {
    if (!fs || !u) return;
    getDoc(doc(fs, 'profiles', u.uid)).then(s => {
      if (s.exists() && s.data().avatar) setAvatar(s.data().avatar);
    }).catch(() => {});
    setAvatarLoaded(true);
  }, [u]);

  useEffect(() => {
    const stop = onValue(query(ref(db, 'lobby'), limitToLast(30)), s => {
      const v = s.val() || {};
      setG(Object.entries(v).filter(([, x]) => Date.now() - x.createdAt < 3 * 3600 * 1000 && x.open).map(([id, x]) => ({ id, ...x })));
    });
    return stop;
  }, []);

  useEffect(() => {
    let gameStop = () => {};
    if (!auth?.currentUser || auth.currentUser.uid !== u.uid) {
      setActive({ loading: false, game: null, message: 'Your session is no longer signed in.' });
      return () => {};
    }
    const activePath = `users/${u.uid}/activeGameId`;
    const activeRef = ref(db, activePath);
    const stop = onValue(activeRef, snap => {
      const id = snap.val();
      if (!id) {
        setActive({ loading: false, game: null, message: '' });
        return;
      }
      gameStop = onValue(ref(db, `games/${id}`), gameSnap => {
        const game = gameSnap.val(), meta = game?.meta, me = game?.players?.[u.uid];
        if (!meta || !me) {
          remove(activeRef).catch(e => { if (import.meta.env.DEV) console.warn('[Dashboard] stale pointer cleanup failed', { path: activePath, code: e?.code || 'UNKNOWN' }); });
          setActive({ loading: false, game: null, message: meta ? 'You are no longer a member of this game.' : 'This game is no longer available.' });
          return;
        }
        const now = Date.now(), expired = meta.status === 'playing' && Number.isFinite(meta.startedAt) && Number.isFinite(meta.duration) && (meta.duration * 60 * 1000) <= (now - meta.startedAt), staleWaiting = meta.status === 'waiting' && Number.isFinite(meta.createdAt) && now - meta.createdAt > 6 * 3600 * 1000;
        if ((meta.status !== 'waiting' && meta.status !== 'playing') || expired || staleWaiting) {
          remove(activeRef).catch(e => { if (import.meta.env.DEV) console.warn('[Dashboard] completed pointer cleanup failed', { path: activePath, code: e?.code || 'UNKNOWN' }); });
          setActive({ loading: false, game: null, message: 'This game has ended.' });
          return;
        }
        setActive({ loading: false, game: { id, meta, player: me }, message: me.alive === false ? 'You were eliminated — spectating remains available from the game link.' : '' });
      }, e => setActive({ loading: false, game: null, message: 'Error loading game' }));
    }, e => setActive({ loading: false, game: null, message: 'Error loading game' }));
    return () => { stop(); gameStop(); };
  }, [u.uid]);

  const returnToGame = async () => {
    if (!active.game || returning) return;
    setReturning(true);
    try {
      const { id } = active.game, s = await get(ref(db, `games/${id}`)), game = s.val(), meta = game?.meta, me = game?.players?.[u.uid];
      const now = Date.now(), expired = meta?.status === 'playing' && Number.isFinite(meta.startedAt) && Number.isFinite(meta.duration) && (meta.duration * 60 * 1000) <= (now - meta.startedAt);
      const staleWaiting = meta?.status === 'waiting' && Number.isFinite(meta.createdAt) && now - meta.createdAt > 6 * 3600 * 1000;
      if (!meta || !me) return setActive({ loading: false, game: null, message: 'This game is no longer available.' });
      if ((meta.status === 'playing' && expired) || (meta.status === 'waiting' && staleWaiting)) return setActive({ loading: false, game: null, message: 'This game has ended.' });
      if (meta.status !== 'waiting' && meta.status !== 'playing') return setActive({ loading: false, game: null, message: 'This game has ended.' });
      if (me.alive === false) return setActive({ loading: false, game: { id, meta, player: me }, message: 'You were eliminated — spectating remains available from the game link.' });
      navigate(`/game/${id}`);
    } catch (x) {
      setActive(o => ({ ...o, message: 'Error loading game' }));
    } finally { setReturning(false); }
  };

  const avatarBlock = avatar ?
    <div style={{ display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
      <div style={{ fontSize: 12, color: 'var(--fg-muted)' }}>Skin {avatar.skin ?? 0} · Hair {avatar.hair ?? 0} · Shirt {avatar.shirt ?? 0} · Pants {avatar.pants ?? 0} · Shoes {avatar.shoes ?? 0}</div>
      <Link className="btn sm g" to="/avatar">Edit Avatar</Link>
    </div> :
    <Button variant="success" size="sm" onClick={() => navigate('/avatar')}>Create Avatar</Button>;

  return (
    <div className="min-h-screen min-h-[100dvh] bg-[var(--bg-page)] text-[var(--fg-primary)]">
      <nav className="border-b border-[var(--border-primary)] bg-[var(--panel)] flex items-center justify-between px-4 py-3">
        <div className="flex items-center gap-4">
          <h1 className="text-xl font-bold">HAUNTERS</h1>
        </div>
        <div className="flex items-center gap-4">
          {avatarBlock}
          <Link className="btn ghost text-sm" to="/account">Account</Link>
          <Link className="btn ghost text-sm" to="/how-to-play">▶ How To Play</Link>
        </div>
      </nav>

      <main className="p-4 md:p-6 max-w-2xl mx-auto">
        <h1 className="text-2xl font-bold tracking-tight text-[var(--fg-primary)] mb-6">Welcome, {u?.displayName || 'player'}</h1>

        {!u?.emailVerified && (
          <div className="bg-[var(--alert-bg)] border border-[var(--alert-border)] text-[var(--alert-text)] rounded-xl p-4 mb-4 flex items-center gap-3">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><path d="M12 16v-4M12 8h.01"/></svg>
            <span>Email not verified — check your inbox.</span>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
          {/* Quick actions */}
          <Card variant="elevated" padding="lg">
            <h2 className="text-sm font-medium text-[var(--fg-muted)] mb-4">Quick Actions</h2>
            <div className="grid grid-cols-2 gap-3">
              <Link to="/home">
                <Button variant="outline" className="w-full justify-center">
                  <span>Home</span>
                </Button>
              </Link>
              <Link to="/create">
                <Button variant="primary" className="w-full justify-center">
                  <span>Create Game</span>
                </Button>
              </Link>
            </div>
            <div className="grid grid-cols-2 gap-3 mt-4">
              <Link to="/join">
                <Button variant="outline" className="w-full justify-center">
                  <span>Join Game</span>
                </Button>
              </Link>
              <Link to="/avatar">
                <Button variant="success" className="w-full justify-center">
                  <span>Avatar Studio</span>
                </Button>
              </Link>
            </div>
          </Card>

          {/* Stats card */}
          <Card variant="elevated" padding="lg">
            <h2 className="text-sm font-medium text-[var(--fg-muted)] mb-4">Statistics</h2>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <p className="text-2xl font-bold text-[var(--haunter)]" id="stat-games">0</p>
                <p className="text-xs text-[var(--fg-muted)]">Games Played</p>
              </div>
              <div>
                <p className="text-2xl font-bold text-[var(--civilian)]" id="stat-wins">0</p>
                <p className="text-xs text-[var(--fg-muted)]">Wins</p>
              </div>
            </div>
          </Card>
        </div>

        <div>
          <h2 className="text-sm font-medium text-[var(--fg-muted)] mb-4">Public Games</h2>
          <div className="grid grid-cols-1 gap-3">
            {g.length === 0 && <p className="text-[var(--fg-muted)]">No public games right now. Create one!</p>}
            {g.map(x => (
              <Card key={x.id} variant="default" padding="md" hover className="transition-colors">
                <div className="flex justify-between items-start">
                  <div>
                    <p className="font-medium">{x.name || 'Unnamed Game'}</p>
                    <p className="text-sm text-[var(--fg-muted)]">{x.radius} m · max {x.max} players</p>
                  </div>
                  <Link to={`/join?code=${x.id}`}>
                    <Button variant="ghost" size="sm">Join</Button>
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </div>
      </main>
    </div>
  );
}