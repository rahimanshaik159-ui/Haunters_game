import { useEffect, useRef, useState, useCallback } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useUser } from '../App.jsx';
import { cfg } from '../config';
import { db } from '../services/firebase';
import { onValue, ref } from 'firebase/database';
import { AvatarMarker } from '../components/AvatarMarker';
import { avatarDataUrl } from '../services/avatar';
import { useGps } from '../hooks/useGps';
import { usePowerUps } from '../hooks/usePowerUps';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { zoneAt, nextShrink, fmt, elapsed, dist, bearing, dir, serverNow } from '../services/gameplay';
import { useTagHold } from '../hooks/useTagHold.js';
import { killCandidates } from '../services/killEligibility.js';
import { absorbShieldHit, cleanupPowerups } from '../services/powerupActions.js';
import { GpsStatus } from '../components/GpsStatus.jsx';
import { PowerUpPanel } from '../components/PowerUpPanel.jsx';
import { PowerUpMapLayers } from '../components/PowerUpMapLayers.jsx';
import { MapContainer, TileLayer, Circle, Polyline, useMap } from 'react-leaflet';
import { AvatarMarker } from '../components/AvatarMarker.jsx';

const G = cfg.game;

function Follow({ p }) {
  const m = useMap();
  useEffect(() => { if (p) m.setView([p.lat, p.lng], m.getZoom()); }, [!!p]);
  return null;
}

export default function LandscapeHUD() {
  const { id } = useParams();
  const u = useUser();
  const navigate = useNavigate();
  const [g, setG] = useState(undefined);
  const [me, setMe] = useState(undefined);
  const [problem, setProblem] = useState('');
  const [hold, setHold] = useState({ active: false, progress: 0 });
  const [killNotice, setKillNotice] = useState('');
  const [targetId, setTargetId] = useState(null);

  // GPS + power-up state
  const { pos, posR, gps, sync, online, retry } = useGps({
    gameId: id,
    uid: u?.uid,
    onFix: v => { /* GPS fix handled in gameplay logic */ }
  });

  const { inventory, role, sNow, cooldowns, mine, selected, setSelected, busy } = usePowerUps({
    id, g, u, me, pos, posR, now: sNow, graceRef: { current: false }
  });

  // Load game state
  useEffect(() => {
    if (!id) return;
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

    const stopPlayer = onValue(ref(db, `games/${id}/players/${u?.uid}`), snap => {
      const player = snap.val();
      if (player) setMe(player);
    });

    return () => { /* cleanup handled by onValue */ };
  }, [id, u?.uid]);

  // Game end checks (host only)
  useEffect(() => {
    if (!playing || !isHost) return;
    let pending = false, stopped = false;
    const timer = setInterval(async () => {
      const current = latest.current;
      if (stopped || pending || current?.meta?.status !== 'playing') return;
      const anyAlive = Object.values(current.players || {}).some(p => p.role === 'civilian' && p.alive);
      if (anyAlive && elapsed(current.meta, serverNow()) < current.meta.duration * 60) return;
      pending = true;
      try {
        await closeRoom(db, id, current, anyAlive ? 'civilians' : 'haunters');
      } catch { pending = false; if (!stopped) setProblem('Match close failed. Retrying…'); }
    }, 1000);
    return () => { stopped = true; clearInterval(timer); };
  }, [playing, isHost, id]);

  // Orientation bridge
  useEffect(() => {
    const isPlaying = g?.meta?.status === 'playing';
    try {
      if (window.HAUNTERS && typeof window.HAUNTERS.setGameplayOrientation === 'function') {
        window.HAUNTERS.setGameplayOrientation(isPlaying);
      }
    } catch {}
    return () => {
      try {
        if (window.HAUNTERS && typeof window.HAUNTERS.setGameplayOrientation === 'function') {
          window.HAUNTERS.setGameplayOrientation(false);
        }
      } catch {}
    };
  }, [g?.meta?.status]);

  if (g === undefined) return <div className="landscape-hud flex items-center justify-center"><div className="animate-spin w-8 h-8 border-2 border-[var(--civilian)] border-t-transparent rounded-full" /></div>;
  if (!g || !g.meta) return <div className="landscape-hud flex items-center justify-center text-[var(--muted)]">Game not found</div>;
  if (!me) return <div className="landscape-hud flex items-center justify-center"><Link to="/dashboard" className="btn ghost">Back</Link></div>;

  const status = g.meta.status;
  const playing = status === 'playing';
  const civ = me.role === 'civilian';
  const isHost = g.meta.host === u.uid;
  const latest = useRef(g);
  latest.current = g;

  const s = g.meta;
  const sec = playing ? elapsed(s, serverNow()) : 0;
  const z = zoneAt(s, sec);
  const zn = zoneAt(s, sec + nextShrink(s, sec) + 1);
  const center = s.config?.center || s.center || { lat: 0, lng: 0 };
  const toC = pos ? bearing(pos, center) : 0;

  const { inventory, role, sNow, cooldowns, mine, selected, setSelected, busy } = usePowerUps({
    id, g, u, me, pos, posR, now: sNow, graceRef: { current: false }
  });

  const killNow = serverNow();
  const killOptions = { range: G.killRange, maxAccuracy: G.killMaxAcc, maxAge: G.killLocationMaxAgeMs };
  const candidates = killCandidates(g.players, u.uid, { ...pos, role: me.role, alive: me.alive }, killNow, killOptions);
  const killStabilityR = useRef(new Map());
  const candidateIds = new Set(candidates.map(([k]) => k));
  for (const key of killStabilityR.current.keys()) if (!candidateIds.has(key)) killStabilityR.current.delete(key);
  const stableCandidates = candidates.filter(([key]) => {
    const state = killStabilityR.current.get(key) || { count: 0, lastSample: null };
    const sample = `${pos?.fixAt || ''}:${g.players[key]?.fixAt || ''}`;
    if (state.lastSample !== sample) { state.count += 1; state.lastSample = sample; killStabilityR.current.set(key, state); }
    return state.count >= 2;
  });
  const target = stableCandidates.find(([k]) => k === targetId) || stableCandidates[0];
  const others = civ ? Object.entries(g.players).filter(([k, o]) => k !== u.uid && o.alive && o.pos !== 0 && o.ts && sNow - o.ts < 15000 && pos && dist(pos, o) <= pu.alertRadius && o.role === 'haunter') : candidates;

  const { hold: holdState, killNotice: kn, releaseKill, startKill } = useTagHold({
    db, id, uid: u.uid, gR: { current: g }, posR, target: target?.[1], options: killOptions, holdMs: G.killHoldMs, select: setTargetId
  });

  const releaseKill = () => {
    if (holdTimer.current) clearTimeout(holdTimer.current);
    if (holdTicker.current) clearInterval(holdTicker.current);
    holdTimer.current = null; holdTicker.current = null;
    setHold({ active: false, progress: 0, message: hold.active ? 'Hold cancelled.' : '' });
  };

  const finishKill = async (idToKill) => {
    if (!validTarget(idToKill)) { releaseKill(); setKillNotice('Cancelled: target location is no longer reliable.'); return; }
    if (await absorbShieldHit({ id, victimUid: idToKill, effects: gR.current.powerups?.effects })) {
      releaseKill(); setKillNotice('Target\'s Energy Shield absorbed the hit and broke.'); return;
    }
    const result = await runTransaction(ref(db, `games/${id}/players/${idToKill}`), p => {
      if (!p || p.role !== 'civilian' || p.alive !== true) return;
      const n = serverNow();
      if (!isKillEligible({ attackerId: u.uid, attacker: { ...posR.current, role: me.role, alive: me.alive }, targetId: idToKill, target: p, now: n, ...killOptions })) return;
      return { ...p, alive: false, health: 0, by: u.uid };
    });
    releaseKill();
    if (result.committed) { setKillNotice('Civilian eliminated.'); navigator.vibrate?.([80, 40, 80]); }
    else setKillNotice('Cancelled: target changed before elimination.');
  };

  const startKill = () => {
    if (!target || hold.active) return;
    const idToKill = target[0];
    setTargetId(idToKill);
    if (!validTarget(idToKill)) return setKillNotice(`GPS accuracy is too low for a ${G.killRange} m elimination.`);
    setKillNotice('');
    const started = Date.now();
    setHold({ active: true, progress: 0, message: 'Holding… 3 seconds' });
    holdTicker.current = setInterval(() => {
      const progress = Math.min(1, (Date.now() - started) / G.killHoldMs);
      if (!validTarget(idToKill)) { releaseKill(); setKillNotice('Cancelled: target moved or GPS became stale.'); return; }
      setHold({ active: true, progress, message: `Holding… ${Math.max(0, Math.ceil((G.killHoldMs - (Date.now() - started)) / 1000))} seconds` });
    }, 50);
    holdTimer.current = setTimeout(() => finishKill(idToKill), G.killHoldMs);
  };

  const validTarget = (id = targetId) => {
    const p = posR.current, latest = gR.current.players?.[id], n = serverNow();
    return isKillEligible({ attackerId: u.uid, attacker: { ...p, role: me.role, alive: me.alive }, targetId: id, target: latest, now: n, ...killOptions });
  };

  const exitGame = () => navigate('/dashboard');

  const cl = Object.values(g.players).filter(x => x.role === 'civilian' && x.alive).length;
  const danger = civ && others[0];
  useEffect(() => { if (danger && pos && Date.now() - lastRt.current > 20000) { lastRt.current = Date.now(); route(pos, center).then(setRt); } if (!danger) setRt(null); }, [!!danger]);

  const clCount = Object.values(g.players).filter(p => p.role === 'civilian' && p.alive).length;
  const hauCount = Object.values(g.players).filter(p => p.role === 'haunter' && p.alive).length;

  return (
    <div className="landscape-hud min-h-screen min-w-screen relative">
      {/* MAP - Full Screen */}
      <div className="map-container absolute inset-0">
        <MapContainer center={[center.lat, center.lng]} zoom={16} style={{ height: '100%', width: '100%' }}>
          <TileLayer url={cfg.tiles} attribution={cfg.attribution} />
          {/* Safe Zone */}
          <Circle center={[center.lat, center.lng]} radius={z} pathOptions={{ color: '#ff304f', weight: 3, fillOpacity: 0.08 }} />
          {/* Next Zone Preview */}
          <Circle center={[center.lat, center.lng]} radius={zn} pathOptions={{ color: '#22c55e', weight: 2, dashArray: '8,8', fill: false }} />

          {/* Self Marker */}
          {pos && (
            <AvatarMarker
              position={pos}
              uid={u.uid}
              name={me.name}
              avatar={me.avatar}
              team={me.role}
              heading={toC}
              alive={true}
            />
          )}
          {pos && <Circle center={[pos.lat, pos.lng]} radius={pos.acc} pathOptions={{ weight: 1, opacity: 0.3, color: '#666' }} />}

          {/* Other Players */}
          {(!civ ? others : []).map(([k, o]) => (
            <AvatarMarker
              key={k}
              position={o}
              uid={k}
              name={o.name}
              avatar={o.avatar}
              team={o.role}
              heading={o.heading || 0}
              alive={o.alive}
            />
          ))}

          {/* Route to safe zone */}
          {rt && <Polyline positions={rt} pathOptions={{ color: '#22c55e', weight: 3, dashArray: '10,10' }} />}

          <PowerUpMapLayers pu={pu} />
          <Follow p={pos} />
        </MapContainer>
      </div>

      {/* TOP LEFT: Avatar + Role + Health */}
      <div className="hud-top-left fixed top-4 left-4 sm:top-6 sm:left-6 z-[var(--z-fixed)]">
        <div className="bg-[var(--panel)] border border-[var(--border)] rounded-2xl p-3 shadow-[0_8px_32px_var(--shadow-lg)] min-w-[180px]">
          <div className="flex items-center gap-3 mb-2">
            <div className="avatar-portrait rounded-full w-12 h-12 bg-[var(--panel-2)] border-2 flex items-center justify-center text-lg font-medium" style={{ borderColor: role === 'haunter' ? 'var(--haunter)' : 'var(--civilian)' }}>
              {me?.name ? me.name[0] : '—'}
            </div>
            <div>
              <div className="text-xs text-[var(--muted)]">Role</div>
              <div className="text-xs font-medium" style={{ color: role === 'haunter' ? 'var(--haunter)' : 'var(--civilian)' }}>
                {role === 'haunter' ? 'Haunter' : 'Civilian'}
              </div>
            </div>
          </div>
          <div className="mt-2">
            <div className="flex items-center gap-2">
              <div className="flex-1 h-2 bg-[var(--bar-bg)] rounded-full overflow-hidden">
                <div
                  className="h-full bg-[var(--health)] rounded-full transition-all duration-300 ease-out"
                  style={{ width: `${Math.max(0, Math.min(100, me?.health ?? 100))}%` }}
                />
              </div>
              <span className="text-[var(--muted)] text-xs font-medium w-12 text-right">{me?.health ?? 100}%</span>
            </div>
          </div>
        </div>
      </div>

      {/* TOP CENTRE: Match Countdown + Safe Zone */}
      <div className="hud-top-center fixed top-4 left-1/2 -translate-x-1/2 sm:top-6 z-[var(--z-fixed)]">
        <div className="bg-[var(--panel)] border border-[var(--border)] rounded-2xl px-5 py-3 shadow-[0_8px_32px_var(--shadow-lg)] text-center min-w-[200px]">
          <div className="text-lg font-bold text-[var(--text)]" id="countdown">
            {fmt(Math.max(0, s.duration * 60 - sec))}
          </div>
          <div className="text-xs text-[var(--muted)]" id="safzone">Safe zone: {Math.round(z)} m</div>
          <div className="text-xs text-[var(--muted)]" id="nextshrink">Shrinks in: {fmt(nextShrink(s, sec))}</div>
          <div className="w-full h-1.5 bg-[var(--bar-bg)] rounded-full overflow-hidden mt-2">
            <div
              className="h-full bg-[var(--health)] rounded-full transition-all duration-300 ease-out"
              style={{ width: `${(z / s.radius) * 100}%` }}
            />
          </div>
        </div>
      </div>

      {/* TOP RIGHT: GPS + Sound + Network */}
      <div className="hud-top-right fixed top-4 right-4 sm:top-6 sm:right-4 z-[var(--z-fixed)] flex items-center gap-2">
        <div className="bg-[var(--panel)] border border-[var(--border)] rounded-xl px-3 py-2 flex items-center gap-2">
          <div className="w-6 h-6 rounded-full flex items-center justify-center text-xs" style={{ background: gps?.state === 'ok' ? 'var(--health)' : gps?.state === 'poor' ? 'var(--reward)' : 'var(--danger)', color: 'white' }}>
            {gps?.state === 'ok' ? '✓' : gps?.state === 'poor' ? '~' : gps?.state === 'denied' ? '✕' : '?'}
          </div>
          <span className="text-xs font-medium text-[var(--muted)]">{gps?.acc ? `±${Math.round(gps.acc)}m` : '—'}</span>
        </div>
        <button
          className="w-8 h-8 rounded-xl bg-[var(--panel)] border border-[var(--border)] flex items-center justify-center"
          onClick={() => setSound(!sound)}
          aria-label="Toggle sound"
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ color: sound ? 'var(--civilian)' : 'var(--muted)' }}>
            <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
            <path d="M19.07 4.93a10 10 0 0 1 0 14.14M15.54 8.46a5 5 0 0 1 0 7.07" />
            {sound ? '' : <line x1="1" y1="1" x2="23" y2="23" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />}
          </svg>
        </button>
      </div>

      {/* LEFT SIDE: Team Status + Active Effects */}
      <div className="hud-left fixed left-4 top-24 sm:left-6 sm:top-28 z-[var(--z-fixed)] max-w-xs">
        <div className="bg-[var(--panel)] border border-[var(--border)] rounded-2xl p-3 shadow-[0_8px_32px_var(--shadow-lg)] mb-3">
          <div className="text-xs font-medium text-[var(--muted)] mb-2">Team Status</div>
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-[var(--civilian)] opacity-70" />
              <span className="text-[var(--muted)] text-xs">Civilians</span>
              <span className="font-bold text-[var(--civilian)]">{cl}</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-[var(--haunter)] opacity-70" />
              <span className="text-[var(--muted)] text-xs">Haunters</span>
              <span className="font-bold text-[var(--haunter)]">{hauCount}</span>
            </div>
          </div>
        </div>
        {me?.activeEffects && me.activeEffects.length > 0 && (
          <div className="bg-[var(--panel)] border border-[var(--border)] rounded-2xl p-3 shadow-[0_8px_32px_var(--shadow-lg)]">
            <div className="text-xs font-medium text-[var(--muted)] mb-2">Active Effects</div>
            {me.activeEffects.map((eff, i) => (
              <div key={i} className="text-xs flex items-center justify-between">
                <span className="capitalize">{eff.type}</span>
                <span className="text-[var(--muted)]">
                  {eff.duration > 0 ? `${Math.max(0, Math.ceil((eff.endsAt - sNow) / 1000))}s` : 'Expired'}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* RIGHT SIDE: Elimination + Map Controls */}
      <div className="hud-right fixed right-4 top-24 sm:right-6 sm:top-28 z-[var(--z-fixed)] max-w-xs">
        {role === 'haunter' && (
          <div className="bg-[var(--panel)] border border-[var(--border)] rounded-2xl p-3 shadow-[0_8px_32px_var(--shadow-lg)] mb-3">
            <div className="text-xs font-medium text-[var(--muted)] mb-2">Eliminate</div>
            <button
              className="w-full bg-[var(--haunter)] text-white py-2 rounded-lg mb-2 text-sm font-medium transition-colors disabled:opacity-50"
              onClick={startKill}
              disabled={!target || hold.active || !canEliminate}
            >
              {hold.active ? (
                <>
                  <div className="flex items-center justify-center gap-2 mb-1">
                    <div className="w-16 h-1.5 bg-white/30 rounded-full overflow-hidden">
                      <div className="h-full bg-white rounded-full transition-all duration-50" style={{ width: `${hold.progress * 100}%` }} />
                    </div>
                    <span className="text-xs font-mono">{Math.ceil(G.killHoldMs / 1000 - (Date.now() - hold.started) / 1000)}s</span>
                  </div>
                  <div className="text-xs text-white/80">Hold steady...</div>
                </>
              ) : target ? (
                `Hold to eliminate ${target[1]?.name || 'Civilian'}`
              ) : (
                'No target in range'
              )}
            </button>
            {stableCandidates.length === 0 && !target && (
              <p className="text-xs text-[var(--muted)] text-center">No Civilian within {G.killRange}m</p>
            )}
          </div>
        )}

        <div className="bg-[var(--panel)] border border-[var(--border)] rounded-2xl p-3 shadow-[0_8px_32px_var(--shadow-lg)] space-y-2">
          <button
            className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl bg-[var(--panel-2)] border border-[var(--border)] text-[var(--text)] text-sm font-medium hover:bg-[var(--haunter)] hover:border-[var(--haunter)] hover:text-white transition-all duration-200"
            onClick={() => { try { if (window.HAUNTERS && typeof window.HAUNTERS.setGameplayOrientation === 'function') window.HAUNTERS.setGameplayOrientation(false); } catch {}; navigate('/dashboard'); }}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
              <circle cx="12" cy="10" r="3" />
            </svg>
            <span>Exit</span>
          </button>

          <button
            className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl bg-[var(--panel-2)] border border-[var(--border)] text-[var(--text)] text-sm font-medium hover:bg-[var(--civilian)] hover:border-[var(--civilian)] hover:text-white transition-all duration-200"
            onClick={() => { try { if (window.HAUNTERS && typeof window.HAUNTERS.setGameplayOrientation === 'function') window.HAUNTERS.setGameplayOrientation(false); } catch {}; navigate('/dashboard'); }}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M19 12H5M12 19l-7-7 7-7" />
            </svg>
            <span>Exit</span>
          </button>

          <button
            className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl bg-[var(--panel-2)] border border-[var(--border)] text-[var(--text)] text-sm font-medium hover:bg-[var(--civilian)] hover:border-[var(--civilian)] hover:text-white transition-all duration-200"
            onClick={() => { try { if (window.HAUNTERS && typeof window.HAUNTERS.setGameplayOrientation === 'function') window.HAUNTERS.setGameplayOrientation(false); } catch {}; navigate('/dashboard'); }}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="10" />
              <line x1="12" y1="8" x2="12" y2="12" />
              <line x1="12" y1="16" x2="12.01" y2="16" />
            </svg>
            <span>Recenter</span>
          </button>
        </div>
      </div>

      {/* BOTTOM CENTRE: Power-up Inventory */}
      <div className="hud-bottom-center fixed bottom-4 left-1/2 -translate-x-1/2 z-[var(--z-fixed)] flex gap-1.5 px-2">
        {inventory.map((item, i) => {
          const cd = cooldowns?.[item.type] || 0;
          const isActive = sNow < (mine.find(m => m.type === item.type)?.endsAt ?? 0);
          const timeLeft = isActive ? Math.max(0, Math.ceil((mine.find(m => m.type === item.type)?.endsAt ?? 0) - sNow) / 1000) : '';
          return (
            <button
              key={i}
              className={`w-10 h-10 rounded-xl flex items-center justify-center transition-all duration-200 ${
                selected === i ? 'bg-[var(--haunter)] text-white ring-2 ring-[var(--haunter)]' :
                'bg-[var(--panel-2)] text-[var(--muted)] hover:bg-[var(--panel-3)]'
              } ${isActive ? 'animate-pulse-glow' : ''}`}
              onClick={() => setSelected(selected === i ? null : i)}
              disabled={busy}
              title={item ? `${item.name}: ${item.description}` : 'Empty'}
            >
              {item ? (
                <div className="text-xs font-medium">{item.name}</div>
              ) : (
                <div className="text-[var(--muted)] opacity-50">—</div>
              )}
              {timeLeft && <div className="absolute -top-4 left-1/2 -translate-x-1/2 text-[10px] font-mono bg-[var(--bg)] px-1 rounded">{timeLeft}s</div>}
            </button>
          );
        })}
      </div>

      {/* BOTTOM LEFT: GPS Status + Emergency Exit */}
      <div className="hud-bottom-left fixed bottom-4 left-4 z-[var(--z-fixed)]">
        <div className="bg-[var(--panel)] border border-[var(--border)] rounded-2xl p-3 shadow-[0_8px_32px_var(--shadow-lg)] space-y-2 min-w-[180px]">
          <div className="flex items-center gap-2">
            <div className="w-2.5 h-2.5 rounded-full" style={{ background: gps?.state === 'ok' ? 'var(--health)' : gps?.state === 'poor' ? 'var(--reward)' : gps?.state === 'denied' ? 'var(--danger)' : 'var(--muted)' }} />
            <span className="text-xs text-[var(--muted)]">
              {gps?.state === 'ok' ? 'GPS connected' : gps?.state === 'poor' ? `Poor (±${Math.round(gps.acc)}m)` : gps?.state === 'denied' ? 'Location denied' : 'Searching…'}
            </span>
          </div>
          <div className="flex items-center gap-2 text-xs text-[var(--muted)]">
            <span className="flex items-center gap-1">
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M1 12a11 11 0 1 0 22 0 11 11 0 0 0-22 0z"/><path d="M12 16v-4"/></svg>
              <span>{online ? 'Online' : 'Offline'}</span>
            </span>
            <span className="flex items-center gap-1">
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="22 12 18 12 15 21 9 3 6 3 2 12"/></svg>
              <span>{sync?.state === 'ok' ? 'Synced' : 'Syncing…'}</span>
            </span>
          </div>
          <button
            className="w-full mt-2 py-2 rounded-xl bg-[var(--danger)] text-white text-sm font-medium hover:brightness-110 transition-all"
            onClick={exitGame}
          >
            Emergency Exit
          </button>
        </div>
      </div>

      {/* KILL NOTICE TOAST */}
      {killNotice && (
        <div className="fixed bottom-24 left-1/2 -translate-x-1/2 z-[var(--z-toast)] animate-slide-up">
          <div className="bg-[var(--alert-bg)] border border-[var(--alert-border)] text-[var(--alert-text)] px-4 py-3 rounded-xl shadow-[0_8px_32px_var(--shadow-lg)] flex items-center gap-3 max-w-md">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><path d="M12 8v4M12 16h.01"/></svg>
            <span className="text-sm font-medium">{killNotice}</span>
          </div>
        </div>
      )}
    </div>
  );
}

export default LandscapeHUD;