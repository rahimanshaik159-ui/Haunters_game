import { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useUser } from '../App.jsx';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { Input } from '../components/ui/Input';
import { Alert } from '../components/ui/Alert';
import { db } from '../services/firebase';
import { ref, get, set } from 'firebase/database';
import { sha, rid } from '../services/gameplay';
import { MapContainer, TileLayer, Circle, Marker, useMapEvents, useMap } from 'react-leaflet';
import L from 'leaflet';
import { MapPin } from 'lucide-react';

L.Icon.Default.mergeOptions({
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
});

const Pick = ({ c, set }) => {
  const setCenter = useMapEvents({
    click: e => set(e.latlng)
  });
  return null;
};

const Fly = ({ c }) => {
  const m = useMap();
  useEffect(() => {
    m.setView([c.lat, c.lng], m.getZoom() < 13 ? 14 : m.getZoom());
  }, [c.lat, c.lng]);
  return null;
};

export default function CreateGame() {
  const u = useUser();
  const navigate = useNavigate();
  const searchInput = useRef(null);
  const searchingRef = useRef(false);
  const [center, setCenter] = useState({ lat: 20.59, lng: 78.96 });
  const [form, setForm] = useState({
    name: '',
    radius: 500,
    duration: 30,
    haunters: 1,
    max: 8,
    pub: true,
    pass: '',
    shrinkMin: 5,
  });
  const [error, setError] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [searching, setSearching] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    navigator.geolocation?.getCurrentPosition(
      pos => setCenter({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
      err => {
        if (err.code === 1) setError('Location permission denied. Click the map to choose the centre.');
        else if (err.code === 3) setError('GPS timed out. Click the map or use Search to set the centre.');
        else setError('Location unavailable. Click the map or use Search to set the centre.');
      },
      { enableHighAccuracy: true, timeout: 20000, maximumAge: 10000 }
    );
  }, []);

  const updateForm = (key, value) => setForm(prev => ({ ...prev, [key]: value }));

  const search = async () => {
    if (!searchQuery.trim() || searchingRef.current) return;
    searchingRef.current = true;
    setSearching(true);
    setError('');
    try {
      const response = await fetch(`https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(searchQuery)}`);
      if (!response.ok) {
        setError(`Search failed: ${response.status}. Click the map instead.`);
        return;
      }
      const results = await response.json();
      if (results[0]) {
        setCenter({ lat: +results[0].lat, lng: +results[0].lon });
      } else {
        setError(`No results found for "${searchQuery}".`);
      }
    } catch (err) {
      setError('Search request failed. Check connection or click the map.');
    } finally {
      searchingRef.current = false;
      setSearching(false);
    }
  };

  const runSearch = (e) => {
    e.preventDefault();
    e.stopPropagation();
    search();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (form.name.trim().length < 3) return setError('Game name must be at least 3 characters.');
    if (form.haunters >= form.max) return setError('Haunters must be fewer than max players.');

    setLoading(true);
    try {
      let id;
      for (let i = 0; i < 8; i++) {
        id = rid();
        const exists = await get(ref(db, `games/${id}/meta`));
        if (!exists.exists()) break;
        id = null;
      }
      if (!id) return setError('Could not generate a unique game ID. Please try again.');

      const meta = {
        name: form.name.trim(),
        host: u.uid,
        center: center,
        radius: +form.radius,
        duration: +form.duration,
        haunters: +form.haunters,
        max: +form.max,
        pub: form.pub,
        shrinkMin: +form.shrinkMin,
        status: 'waiting',
        createdAt: Date.now(),
      };
      if (form.pass) meta.passHash = await sha(form.pass + id);

      await set(ref(db, `games/${id}/meta`), meta);
      await set(ref(db, `games/${id}/config/center`), center);
      if (form.pass) await set(ref(db, `games/${id}/passHash`), await sha(form.pass + id));
      await set(ref(db, `games/${id}/players/${u.uid}`), { name: u.displayName || 'Host', ready: true, alive: true, health: 100 });
      await set(ref(db, `users/${u.uid}/activeGameId`), id);
      if (form.pub) await set(ref(db, `lobby/${id}`), { name: meta.name, host: u.uid, radius: meta.radius, max: meta.max, createdAt: meta.createdAt, open: true });

      navigate(`/game/${id}`);
    } catch (err) {
      setError(err.message || 'Failed to create game');
    }
  };

  const runSearch = (e) => {
    e.preventDefault();
    e.stopPropagation();
    search();
  };

  const handleFormSubmit = (e) => {
    if (document.activeElement === searchInput.current) {
      runSearch(e);
      return;
    }
    handleSubmit(e);
  };

  return (
    <div className="min-h-screen min-h-[100dvh] bg-[var(--bg-page)] text-[var(--fg-primary)]">
      <nav className="border-b border-[var(--border-primary)] bg-[var(--panel)] flex items-center justify-between px-4 py-3">
        <div className="flex items-center gap-4">
          <h1 className="text-xl font-bold">HAUNTERS</h1>
        </div>
        <Link to="/dashboard" className="btn ghost text-sm">← Back</Link>
      </nav>

      <main className="p-4 md:p-6 max-w-2xl mx-auto">
        <h1 className="text-2xl font-bold tracking-tight text-[var(--fg-primary)] mb-6">Create Game</h1>

        <form onSubmit={handleFormSubmit} className="space-y-6">
          {/* Map Search & Center Picker */}
          <Card variant="default" padding="lg">
            <h3 className="text-lg font-bold mb-4">Game Center</h3>
            <div className="flex gap-3 mb-4">
              <input
                ref={searchInput}
                type="search"
                enterKeyHint="search"
                inputMode="search"
                placeholder="Search place (Nominatim)"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter' || e.keyCode === 13) runSearch(e); }}
                onSearch={runSearch}
                style={{ margin: 0, flex: 1 }}
                className="rounded-xl border-2 bg-[var(--panel-2)] px-4 py-3 text-[var(--fg-primary)] focus:outline-none focus:border-[var(--focus-ring)] focus:ring-2 focus:ring-[var(--focus-ring)] transition-colors"
              />
              <Button variant="ghost" size="sm" onClick={runSearch} disabled={searching} style={{ whiteSpace: 'nowrap', flexShrink: 0 }}>
                {searching ? 'Searching…' : 'Search'}
              </Button>
            </div>
            <div className="map mb-4" style={{ height: '300px', borderRadius: 'var(--radius-xl)', overflow: 'hidden' }}>
              <MapContainer center={[center.lat, center.lng]} zoom={13} style={{ height: '100%', width: '100%' }}>
                <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors' />
                <Pick set={setCenter} />
                <Fly c={center} />
                <Marker position={[center.lat, center.lng]} icon={L.icon({
                  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
                  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
                  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
                  iconSize: [25, 41],
                  iconAnchor: [12, 41],
                  popupAnchor: [1, -34],
                  shadowSize: [41, 41]
                })} />
                <Circle center={[center.lat, center.lng]} radius={+form.radius} pathOptions={{ color: 'var(--haunter)', weight: 3, fillOpacity: 0.1 }} />
              </MapContainer>
            </div>
            <p className="text-sm text-[var(--fg-muted)] mb-4">Click the map to set the centre.</p>
          </Card>

          {/* Game Settings */}
          <Card variant="default" padding="lg">
            <h3 className="text-lg font-bold mb-4">Game Settings</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
              <div>
                <label className="block text-sm font-medium text-[var(--fg-muted)] mb-2">Game name</label>
                <Input value={form.name} onChange={(e) => updateForm('name', e.target.value)} maxLength={30} placeholder="My Game" />
              </div>
              <div>
                <label className="block text-sm font-medium text-[var(--fg-muted)] mb-2">Radius</label>
                <select value={form.radius} onChange={(e) => updateForm('radius', e.target.value)} className="w-full rounded-xl border-2 bg-[var(--panel-2)] px-4 py-3 text-[var(--fg-primary)] focus:outline-none focus:border-[var(--focus-ring)] focus:ring-2 focus:ring-[var(--focus-ring)] transition-colors">
                  {[100, 250, 500, 1000, 1500, 2000].map(r => <option key={r} value={r}>{r >= 1000 ? r / 1000 + ' km' : r + ' m'}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-[var(--fg-muted)] mb-2">Duration (min)</label>
                <select value={form.duration} onChange={(e) => updateForm('duration', e.target.value)} className="w-full rounded-xl border-2 bg-[var(--panel-2)] px-4 py-3 text-[var(--fg-primary)] focus:outline-none focus:border-[var(--focus-ring)] focus:ring-2 focus:ring-[var(--focus-ring)] transition-colors">
                  {[15, 30, 45, 60].map(r => <option key={r} value={r}>{r}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-[var(--fg-muted)] mb-2">Shrink every (min)</label>
                <Input type="number" min="1" max="30" value={form.shrinkMin} onChange={(e) => updateForm('shrinkMin', e.target.value)} />
              </div>
              <div>
                <label className="block text-sm font-medium text-[var(--fg-muted)] mb-2">Haunters</label>
                <Input type="number" min="1" max="5" value={form.haunters} onChange={(e) => updateForm('haunters', e.target.value)} />
              </div>
              <div>
                <label className="block text-sm font-medium text-[var(--fg-muted)] mb-2">Max players</label>
                <Input type="number" min="2" max="30" value={form.max} onChange={(e) => updateForm('max', e.target.value)} />
              </div>
              <div>
                <label className="block text-sm font-medium text-[var(--fg-muted)] mb-2">Visibility</label>
                <select value={form.pub} onChange={(e) => updateForm('pub', e.target.value === 'true')} className="w-full rounded-xl border-2 bg-[var(--panel-2)] px-4 py-3 text-[var(--fg-primary)] focus:outline-none focus:border-[var(--focus-ring)] focus:ring-2 focus:ring-[var(--focus-ring)] transition-colors">
                  <option value="true">Public</option>
                  <option value="false">Private</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-[var(--fg-muted)] mb-2">Password (optional)</label>
                <Input value={form.pass} onChange={(e) => updateForm('pass', e.target.value)} placeholder="Leave empty for public" type={form.pub ? 'hidden' : 'password'} />
              </div>
            </div>
          </Card>

          {error && <Alert variant="error">{error}</Alert>}
          <Button type="submit" variant="primary" className="w-full py-3" loading={loading} disabled={loading}>
            {loading ? 'Creating…' : 'Generate Game ID'}
          </Button>
        </form>
      </main>
    </div>
  );
}

function Pick({ c, set }) {
  const setCenter = useMapEvents({
    click: e => set(e.latlng)
  });
  return null;
}

function Fly({ c }) {
  const m = useMap();
  useEffect(() => {
    m.setView([c.lat, c.lng], m.getZoom() < 13 ? 14 : m.getZoom());
  }, [c.lat, c.lng]);
  return null;
}

const updateForm = (key, value) => setForm(prev => ({ ...prev, [key]: value }));

const search = async () => {
  if (!searchQuery.trim() || searchingRef.current) return;
  searchingRef.current = true;
  setSearching(true);
  setError('');
  try {
    const response = await fetch(`https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(searchQuery)}`);
    if (!response.ok) {
      setError(`Search failed: ${response.status}. Click the map instead.`);
      return;
    }
    const results = await response.json();
    if (results[0]) {
      setCenter({ lat: +results[0].lat, lng: +results[0].lon });
    } else {
      setError(`No results found for "${searchQuery}".`);
    }
  } catch (err) {
    setError('Search request failed. Check connection or click the map.');
  } finally {
    searchingRef.current = false;
    setSearching(false);
  }
};

const runSearch = (e) => {
  e.preventDefault();
  e.stopPropagation();
  search();
};

export default CreateGame;