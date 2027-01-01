import { useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useUser } from '../App.jsx';
import { cfg } from '../config';
import { db, fs } from '../services/firebase';
import { onValue, ref, get } from 'firebase/database';
import { AvatarMarker } from '../components/AvatarMarker';
import { avatarDataUrl } from '../services/avatar';
import { useGps } from '../hooks/useGps';
import { usePowerUps } from '../hooks/usePowerUps';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

export default function LandscapeHUD() {
  const { id } = useParams();
  const u = useUser();
  const navigate = useNavigate();
  const [g, setG] = useState(undefined);
  const [me, setMe] = useState(undefined);
  const [msg, setMsg] = useState('');
  const [showPause, setShowPause] = useState(false);

  // GPS + power-up state
  const { pos, posR, gps, sync, online, retry } = useGps({
    gameId: id,
    uid: u?.uid,
    onFix: fix => { /* GPS fix handled in gameplay logic */ }
  });
  const { inventory, role, sNow, cooldowns, mine, selected, setSelected, busy } = usePowerUps({ id, g, u, me, pos, posR, now: sNow, graceRef: undefined });

  // Load game state
  useEffect(() => {
    if (!id) return;
    const gameRef = ref(db, `games/${id}`);
    const metaRef = ref(db, `games/${id}/meta`);
    const playerRef = ref(db, `games/${id}/players/${u?.uid}`);

    const stopMeta = onValue(metaRef, snap => {
      const meta = snap.val();
      if (!meta) return;
      setG(prev => {
        const player = prev?.players?.[u?.uid];
        return { ...prev, meta, me: player };
      });
    });

    const stopPlayer = onValue(playerRef, snap => {
      const player = snap.val();
      if (player) setMe(player);
    });

    return () => { stopMeta(); stopPlayer(); };
  }, [id, u?.uid]);

  // Safe zone calculations
  const z = g?.meta ? zoneAt(g.meta, 0) : 0;
  const zn = g?.meta ? zoneAt(g.meta, 0 + nextShrink(g.meta, 0) + 1) : 0;
  const center = g?.meta?.config?.center || g?.meta?.center || { lat: 0, lng: 0 };

  // HUD state
  const [health, setHealth] = useState(g?.meta?.players?.[u?.uid]?.health ?? 100);
  const [connection, setConnection] = useState('online');
  const [sound, setSound] = useState(true);

  // Emergency exit
  const exitGame = () => {
    navigate('/dashboard');
  };

  return (
    <div className="landscape-hud min-h-screen min-w-screen">
      {/* TOP LEFT: Avatar + Role + Health */}
      <div className="hud-top-left fixed top-4 left-4 sm:top-6 sm:left-6">
        <div className="avatar-portrait rounded-full w-14 h-14 bg-[var(--panel-2)] border-2 border-[var(--haunter)] flex items-center justify-center text-lg font-medium" style={{ color: 'var(--text)' }}>
          {me?.name ? me.name[0] : '—'}
        </div>
        <div className="text-sm mt-1 text-[var(--muted)]">Role</div>
        <div className="text-xs font-medium {role === 'haunter' ? 'text-[var(--haunter)]' : 'text-[var(--civilian)]'} {role === 'haunter' ? 'Haunter' : 'Civilian'}</div>
        <div className="mt-1">
          <div className="w-24 h-2 bg-[var(--bar-bg)] rounded-full overflow-hidden">
            <div
              className="h-full bg-[var(--health)] rounded-full transition-all duration-200 ease-out"
              style={{ width: Math.max(0, Math.min(100, health)) + '%' }}
            />
            <span className="text-[var(--muted)] text-xs ml-1">{Math.round(health)}%</span>
          </div>
        </div>
      </div>

      {/* TOP CENTRE: Match Countdown + Safe Zone */}
      <div className="hud-top-center fixed top-4 right-4 sm:top-6 sm:right-4 flex flex-col items-end gap-2">
        <div className="text-xl font-bold text-[var(--text)]" id="countdown">--:--</div>
        <div className="text-sm text-[var(--muted)]" id="safzone">Safe zone: -- m</div>
        <div className="text-sm text-[var(--muted)]" id="nextshrink">Shrinks in: -- min</div>
        <div
          className="w-20 h-2 bg-[var(--bar-bg)] rounded-full overflow-hidden text-xs"
          style={{ width: '%' }}
        >
          {/* Final-minute warning will change color */}
        </div>
      </div>

      {/* TOP RIGHT: GPS + Sound */}
      <div className="hud-top-right fixed top-4 right-2 sm:top-6 sm:right-2 flex items-center gap-2">
        <div className="w-8 h-8 rounded-full bg-[var(--panel-2)] flex items-center justify-center text-sm" style={{ color: 'var(--muted)' }}>
          {gps?.state === 'ok' ? '✓' : gps?.state === 'poor' ? '⚠' : gps?.state === 'denied' ? '✕' : '—'}
        </div>
        <div className="text-sm text-[var(--muted)]">{gps?.acc ? ±Math.round(gps.acc) + ' m' : '—'}</div>
        <div className="hidden sm:block w-6 h-6 rounded-full bg-[var(--success)]" onClick={ () => setSound(!sound) } />
      </div>

      {/* LEFT SIDE: Civilians/Haunters + Effects */}
      <div className="hud-left fixed left-4 top-20 sm:left-6 sm:top-24 max-w-sm">
        <div className="text-xs font-medium text-[var(--muted)] mb-2">Team Status</div>
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="w-3 h-3 rounded-full bg-[var(--civilian)] opacity-70" />
            <span className="text-[var(--muted)]">Civilians</span>
            <span className="text-[var(--muted)]">{/* civ count */}</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-3 h-3 rounded-full bg-[var(--haunter)] opacity-70" />
            <span className="text-[var(--muted)]">Haunters</span>
            <span className="text-[var(--muted)]">{/* hau count */}</span>
          </div>
        </div>
        {me?.activeEffects && me.activeEffects.length > 0 && (
          <div>
            <div className="text-xs font-medium text-[var(--muted)] mb-2">Active Effects</div>
            {me.activeEffects.map((eff, i) => (
              <div key={i} className="text-xs">
                {eff.type}: {eff.duration > 0 ? `${Math.max(0, eff.duration - Date.now() + eff.at) / 1000}s remaining` : 'Expired'}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* RIGHT SIDE: Elimination + Map Controls */}
      <div className="hud-right fixed right-4 top-20 sm:right-6 sm:top-24 max-w-sm">
        {role === 'haunter' && (
          <div>
            <div className="text-xs font-medium text-[var(--muted)] mb-2">Eliminate</div>
            <div>
              <button
                className="w-full bg-[var(--haunter)] text-white py-2 rounded-md mb-2 text-sm font-medium"
                onClick={() => startElimination()}
                disabled={!canEliminate}
              >
                {canEliminate ? 'Hold to Eliminate' : 'No Target'}
              </button>
              <div className="h-6 w-6 rounded-full bg-white/50 absolute -top-1/2 -left-1/2 progress-ring" style={{ width: '40%', transition: 'transform 1s linear' }}>
                <div className="absolute inset-0 rotate-90 transform" style={{ transform: `rotate(${holdProgress}deg)` }} />
              </div>
            </button>
          </div>
        )}
        <button className="mt-4 w-full rounded-md bg-[var(--panel-2)] py-2 text-sm text-[var(--text)] hover:bg-[var(--haunter)] transition-colors">
          <span className="iconify" icon="mdi:crosshairs-gps" style={{ width: '1rem', height: '1rem' }} />
          <span className="ml-2">Recenter Map</span>
        </button>
        <button className="mt-2 w-full rounded-md bg-[var(--panel-2)] py-2 text-sm text-[var(--text)] hover:bg-[var(--haunter)] transition-colors">
          <span className="iconify" icon="mdi:zoom-in" style={{ width: '1rem', height: '1rem' }} />
          <span className="ml-2">Zoom +</span>
        </button>
        <button className="mt-2 w-full rounded-md bg-[var(--panel-2)] py-2 text-sm text-[var(--text)] hover:bg-[var(--haunter)] transition-colors">
          <span className="iconify" icon="mdi:zoom-out" style={{ width: '1rem', height: '1rem' }} />
          <span className="ml-2">Zoom -</span>
        </button>
      </div>

      {/* BOTTOM CENTRE: Power-up Inventory */}
      <div className="hud-bottom-center fixed bottom-4 left-1/2 -translate-x-1/2 flex gap-1">
        {inventory.map((item, i) => {
          const cd = cooldowns?.[item.type] || 0;
          const isActive = sNow < (mine.find(m => m.type === item.type)?.endsAt ?? 0);
          const timeLeft = isActive ? Math.max(0, Math.ceil((mine.find(m => m.type === item.type)?.endsAt ?? 0) - sNow) / 1000) : '';
          return (
            <button
              key={i}
              className="w-8 h-8 rounded-md flex items-center justify-center {selected === i ? 'bg-[var(--haunter)] text-white' : 'bg-[var(--panel-2)] text-[var(--muted)]'}"
              onClick={() => setSelected(selected === i ? null : i)}
              disabled={busy}
              title={item ? `${item.name}: ${item.description}` : 'Empty'}
            >
              {item ? (
                <div className="text-xs">{item.name}</div>
              ) : (
                <div className="opacity-50">—</div>
              )}
              {timeLeft && <div className="text-[10px]">{timeLeft}s</div>}
            </button>
          );
        })}
      </div>

      {/* BOTTOM LEFT: Emergency Exit + GPS */}
      <div className="hud-left-fixed fixed bottom-4 left-4">
        <button
          className="btn-danger w-full py-2 rounded-md text-sm font-medium"
          onClick={exitGame}
        >
          Emergency Exit
        </button>
        <div className="mt-2 text-xs text-[var(--muted)]">
          {gps?.state === 'ok' ? 'GPS connected' : gps?.state === 'denied' ? 'Location denied' : 'Searching…'}
        </div>
      </div>
    </div>
  );
}
