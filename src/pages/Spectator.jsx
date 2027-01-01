import { useEffect, useRef, useState } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import { useUser } from '../App.jsx';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { Avatar } from '../components/ui/Avatar';
import { StatusChip } from '../components/ui/StatusChip';
import { db } from '../services/firebase';
import { ref, onValue } from 'firebase/database';
import { cfg } from '../config';
import { MapContainer, TileLayer, Circle } from 'react-leaflet';
import L from 'leaflet';
import { AvatarMarker } from '../components/AvatarMarker';
import { avatarDataUrl } from '../services/avatar';
import { fmt, elapsed, zoneAt, nextShrink, dist, bearing, dir } from '../services/gameplay';
import { useGps } from '../hooks/useGps';
import { usePowerUps } from '../hooks/usePowerUps';
import { GpsStatus } from '../components/GpsStatus.jsx';
import { PowerUpPanel } from '../components/PowerUpPanel.jsx';
import { PowerUpMapLayers } from '../components/PowerUpMapLayers.jsx';

export default function Spectator() {
  const { id } = useParams();
  const u = useUser();
  const navigate = useNavigate();
  const [g, setG] = useState(undefined);
  const [msg, setMsg] = useState('');

  useEffect(() => {
    const gameRef = ref(db, `games/${id}`);
    const unsub = onValue(gameRef, snap => {
      const game = snap.val();
      if (!game) {
        setG(null);
        return;
      }
      setG(game);
    });
    return () => unsub();
  }, [id]);

  if (!g || !g.meta) return <div className="min-h-screen min-h-[100dvh] flex items-center justify-center"><p className="text-[var(--fg-muted)]">Game not found.</p></div>;

  const m = g.meta;
  const players = Object.entries(g.players || {});
  const civilians = players.filter(([, p]) => p.role === 'civilian' && p.alive).length;
  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  const sec = elapsed(m, now);
  const z = zoneAt(m, sec);
  const zn = zoneAt(m, sec + nextShrink(m, sec) + 1);
  const center = m.config?.center || m.center || { lat: 0, lng: 0 };

  const alivePlayers = players.filter(([, p]) => p.alive && Number.isFinite(p.lat) && Number.isFinite(p.lng));
  const cl = alivePlayers.filter(([, p]) => p.role === 'civilian').length;
  const hau = alivePlayers.filter(([, p]) => p.role === 'haunter').length;

  return (
    <div className="min-h-screen min-h-[100dvh] bg-[var(--bg-page)] text-[var(--fg-primary)]">
      <nav className="border-b border-[var(--border-primary)] bg-[var(--panel)] px-4 py-3">
        <div className="flex items-center justify-between">
          <h1 className="text-xl font-bold">Spectator Mode</h1>
          <Link to="/dashboard" className="btn ghost text-sm">Leave Match</Link>
        </div>
      </nav>

      <main className="p-4 md:p-6 max-w-4xl mx-auto">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-[var(--haunter)] mb-2">SPECTATOR MODE</h1>
          <p className="text-[var(--fg-muted)]">You have been eliminated. Watch the match unfold.</p>
          <p className="text-sm text-[var(--fg-muted)] mt-1">
            Time remaining: {fmt(Math.max(0, m.duration * 60 - sec))} · Civilians remaining: {cl}
          </p>
        </div>

        <div className="map mb-6" style={{ height: '400px', borderRadius: 'var(--radius-xl)' }}>
          <MapContainer center={[center.lat, center.lng]} zoom={16} style={{ height: '100%', width: '100%' }}>
            <TileLayer url={cfg.tiles} attribution={cfg.attribution} />
            <Circle center={[center.lat, center.lng]} radius={z} pathOptions={{ color: '#ff304f', weight: 3, fillOpacity: 0.08 }} />
            <Circle center={[center.lat, center.lng]} radius={zn} pathOptions={{ color: '#22c55e', weight: 2, dashArray: '8,8', fill: false }} />
            {alivePlayers.map(([k, p]) => (
              <div key={k}>
                <div className="absolute" style={{ left: '50%', top: '50%' }}>
                  <div className="w-10 h-10 rounded-full bg-[var(--panel-2)] border-2 flex items-center justify-center text-sm font-medium" style={{ borderColor: p.role === 'haunter' ? '#ff304f' : '#00d9ff', transform: 'translate(-50%, -50%)' }}>
                    {p.name ? p.name[0] : '?'}
                  </div>
                </div>
              </div>
            ))}
          </MapContainer>
        </div>

        <div className="flex gap-4 text-sm">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-[var(--civilian)] opacity-70" />
            <span>Civilians: {cl}</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-[var(--haunter)] opacity-70" />
            <span>Haunters: {hau}</span>
          </div>
        </div>

        <div className="mt-6">
          <h3 className="font-medium text-[var(--fg-muted)] mb-3">Active Players</h3>
          <div className="flex flex-wrap gap-2">
            {alivePlayers.map(([k, p]) => (
              <span key={k} className="px-3 py-1 rounded-full text-sm font-medium" style={{ background: p.role === 'haunter' ? 'var(--haunter-soft)' : 'var(--civilian-soft)', border: `1px solid ${p.role === 'haunter' ? 'var(--haunter)' : 'var(--civilian)'}`, color: p.role === 'haunter' ? 'var(--haunter)' : 'var(--civilian)' }}>
                {p.name || 'Player'} {p.role === 'haunter' ? '👻' : '🏃'}
              </span>
            ))}
          </div>
        </div>

        <Link to="/dashboard" className="btn ghost w-full mt-6">Return to Lobby</Link>
      </main>
    </div>
  );
}

export default Spectator;