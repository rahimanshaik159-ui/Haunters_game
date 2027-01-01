import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useUser } from '../App.jsx';
import { cfg } from '../config';
import { db, fs } from '../services/firebase';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { ref, get, set, onValue } from 'firebase/database';
import { createRoom } from '../services/matchV2.js';
import { MapContainer, TileLayer, Circle, Marker, useMapEvents, useMap } from 'react-leaflet';
import L from 'leaflet';

L.Icon.Default.mergeOptions({
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
});

export default function CreateGame() {
  const u = useUser();
  const navigate = useNavigate();
  const searchInput = useRef(null);
  const searchingRef = useRef(false);
  const [c, setC] = useState({ lat: 20.59, lng: 78.96 });
  const [f, setF] = useState({ name: '', radius: 500, duration: 30, haunters: 1, max: 8, pub: true, pass: '', shrinkMin: 5 });
  const [m, setM] = useState('');
  const [q, setQ] = useState('');
  const [searching, setSearching] = useState(false);
  const [avatar, setAvatar] = useState(null);

  useEffect(() => {
    if (!fs || !u) return;
    getDoc(doc(fs, 'profiles', u.uid)).then(s => {
      if (s.exists() && s.data().avatar) setAvatar(s.data().avatar);
    }).catch(() => {});
  }, [u]);

  useEffect(() => {
    navigator.geolocation?.getCurrentPosition(
      p => setC({ lat: p.coords.latitude, lng: p.coords.longitude }),
      e => {
        if (e.code === 1) setM('Location permission denied. Click the map to choose the centre.');
        else if (e.code === 3) setM('GPS timed out. Click the map or use Search to set the centre.');
        else setM('Location unavailable. Click the map or use Search to set the centre.');
      },
      { enableHighAccuracy: true, timeout: 20000, maximumAge: 10000 }
    );
  }, []);

  const k = (n, v) => setF(o => ({ ...o, [n]: v }));
  const search = async () => {
    if (!q.trim() || searchingRef.current) return;
    searchingRef.current = true;
    setSearching(true); setM('');
    try {
      const r = await fetch('https://nominatim.openstreetmap.org/search?format=json&limit=1&q=' + encodeURIComponent(q));
      if (!r.ok) { setM(`Search HTTP error ${r.status}. Click the map instead.`); return; }
      const j = await r.json();
      j[0] ? setC({ lat: +j[0].lat, lng: +j[0].lon }) : setM('No result found for "' + q + '".');
    } catch (err) { setM('Search request failed. Check connection or click the map.'); }
    finally { searchingRef.current = false; setSearching(false); }
  };

  const go = async e => {
    e.preventDefault(); setM('');
    if (f.name.trim().length < 3) return setM('Name must be 3+ characters.');
    if (+f.haunters >= +f.max) return setM('Haunters must be fewer than max players.');
    try {
      let id;
      for (let i = 0; i < 8; i++) {
        id = Array.from(crypto.getRandomValues(new Uint8Array(5)), b => 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'[b % 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'.length]).join('');
        if (!(await get(ref(db, `games/${id}/meta`))).exists()) break;
        id = null;
      }
      if (!id) return setM('Could not find a free ID, try again.');
      const meta = { name: f.name.trim(), host: u.uid, radius: +f.radius, duration: +f.duration, haunters: +f.haunters, max: +f.max, pub: f.pub, shrinkMin: +f.shrinkMin, status: 'waiting', createdAt: Date.now() };
      await createRoom(db, id, meta, c, u, avatar, f.pass);
      navigate(`/game/${id}`);
    } catch (x) { setM(x?.message || 'Error creating game'); }
  };

  const runSearch = e => { e.preventDefault(); e.stopPropagation(); search(); };
  const submit = e => { if (document.activeElement === searchInput.current) { runSearch(e); return; } go(e); };

  return (
    <form onSubmit={submit} className="min-h-screen bg-[var(--bg)] text-[var(--text)]">
      <nav className="border-b border-[var(--border)] bg-[var(--nav)] flex items-center justify-between px-4 py-3">
        <div className="flex items-center gap-4">
          <h1 className="text-xl font-bold">HAUNTERS</h1>
        </div>
        <Link className="btn ghost text-sm" to="/dashboard">← Back</Link>
      </nav>

      <main className="p-4 md:p-6 max-w-2xl mx-auto">
        <h1 className="text-2xl font-bold tracking-tight text-[var(--text)] mb-6">Create Game</h1>

        <div className="flex gap-3 mb-6">
          <input
            ref={searchInput}
            type="search"
            enterKeyHint="search"
            inputMode="search"
            placeholder="Search place (Nominatim)"
            value={q}
            onChange={e => setQ(e.target.value)}
            onKeyDown={e => { if (e.key === 'Enter' || e.keyCode === 13) runSearch(e); }}
            onSearch={runSearch}
            style={{ margin: 0, flex: 1 }}
            className="rounded-md border border-[var(--input-border)] bg-[var(--panel-2)] px-4 py-3 text-[var(--text)] focus:outline-none focus:border-[var(--focus)] transition-colors"
          />
          <button type="button" className="btn ghost text-sm" onClick={runSearch} disabled={searching} style={{ whiteSpace: 'nowrap', flexShrink: 0 }}>
            {searching ? 'Searching…' : 'Search'}
          </button>
        </div>

        <div className="map mb-6">
          <MapContainer center={[c.lat, c.lng]} zoom={5} style={{ height: '100%', borderRadius: 'var(--radius-lg)' }}>
            <TileLayer url={cfg.tiles} attribution={cfg.attribution} />
            <Marker position={[c.lat, c.lng]} />
            <Circle center={[c.lat, c.lng]} radius={+f.radius} pathOptions={{ color: 'var(--haunter)' }} />
          </MapContainer>
        </div>
        <p className="text-sm text-[var(--muted)] mb-4">Click the map to set the centre.</p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
          <div>
            <label className="block text-sm font-medium text-[var(--muted)] mb-2">Game name</label>
            <input value={f.name} onChange={e => k('name', e.target.value)} maxLength={30}
              className="rounded-md border border-[var(--input-border)] bg-[var(--panel-2)] px-4 py-3 text-[var(--text)] focus:outline-none focus:border-[var(--focus)] transition-colors"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-[var(--muted)] mb-2">Radius</label>
            <select value={f.radius} onChange={e => k('radius', e.target.value)}
              className="rounded-md border border-[var(--input-border)] bg-[var(--panel-2)] px-4 py-3 text-[var(--text)] focus:outline-none focus:border-[var(--focus)] transition-colors"
            >
              {[100, 250, 500, 1000, 1500, 2000].map(r => <option key={r} value={r}>{r >= 1000 ? r / 1000 + ' km' : r + ' m'}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-[var(--muted)] mb-2">Duration (min)</label>
            <select value={f.duration} onChange={e => k('duration', e.target.value)}
              className="rounded-md border border-[var(--input-border)] bg-[var(--panel-2)] px-4 py-3 text-[var(--text)] focus:outline-none focus:border-[var(--focus)] transition-colors"
            >
              {[15, 30, 45, 60].map(r => <option key={r} value={r}>{r}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-[var(--muted)] mb-2">Shrink every (min)</label>
            <input type="number" min="1" max="30" value={f.shrinkMin} onChange={e => k('shrinkMin', e.target.value)}
              className="rounded-md border border-[var(--input-border)] bg-[var(--panel-2)] px-4 py-3 text-[var(--text)] focus:outline-none focus:border-[var(--focus)] transition-colors"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-[var(--muted)] mb-2">Haunters</label>
            <input type="number" min="1" max="5" value={f.haunters} onChange={e => k('haunters', e.target.value)}
              className="rounded-md border border-[var(--input-border)] bg-[var(--panel-2)] px-4 py-3 text-[var(--text)] focus:outline-none focus:border-[var(--focus)] transition-colors"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-[var(--muted)] mb-2">Max players</label>
            <input type="number" min="2" max="30" value={f.max} onChange={e => k('max', e.target.value)}
              className="rounded-md border border-[var(--input-border)] bg-[var(--panel-2)] px-4 py-3 text-[var(--text)] focus:outline-none focus:border-[var(--focus)] transition-colors"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-[var(--muted)] mb-2">Visibility</label>
            <select value={f.pub} onChange={e => k('pub', e.target.value === 'true')}
              className="rounded-md border border-[var(--input-border)] bg-[var(--panel-2)] px-4 py-3 text-[var(--text)] focus:outline-none focus:border-[var(--focus)] transition-colors"
            >
              <option value="true">Public</option>
              <option value="false">Private</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-[var(--muted)] mb-2">Private room password</label>
            <input type="password" disabled={f.pub} required={!f.pub} value={f.pass} onChange={e => k('pass', e.target.value)}
              className="rounded-md border border-[var(--input-border)] bg-[var(--panel-2)] px-4 py-3 text-[var(--text)] focus:outline-none focus:border-[var(--focus)] transition-colors"
            />
          </div>
        </div>

        {m && <div className="alert alert-error mb-4"><p>{m}</p></div>}
        <button type="button" className="btn-primary w-full" onClick={go}>Generate Game ID</button>
      </main>
    </form>
  );
}
