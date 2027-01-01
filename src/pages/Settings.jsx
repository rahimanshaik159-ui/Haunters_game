import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useUser } from '../App.jsx';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { Input } from '../components/ui/Input';
import { Alert } from '../components/ui/Alert';
import { Switch } from '../components/ui/Switch';
import { avatarDataUrl } from '../services/avatar';
import { db, fs } from '../services/firebase';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { notification } from 'antd';

export default function Settings() {
  const u = useUser();
  const navigate = useNavigate();
  const [avatar, setAvatar] = useState(null);
  const [name, setName] = useState('');
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  // Sound settings
  const [soundEnabled, setSoundEnabled] = useState(() => localStorage.getItem('soundEnabled') !== 'false');
  const [hapticsEnabled, setHapticsEnabled] = useState(() => localStorage.getItem('hapticsEnabled') !== 'false');
  const [reducedMotion, setReducedMotion] = useState(() => localStorage.getItem('reducedMotion') === 'true');
  const [batterySaver, setBatterySaver] = useState(() => localStorage.getItem('batterySaver') === 'true');
  const [graphicsQuality, setGraphicsQuality] = useState(() => localStorage.getItem('graphicsQuality') || 'high');

  useEffect(() => {
    if (!fs || !u) return;
    getDoc(doc(fs, 'profiles', u.uid)).then(s => {
      if (s.exists()) {
        const data = s.data();
        setName(data.playerName || data.name || '');
        setAvatar(data.avatar || null);
      }
    }).catch(() => {});
  }, [u]);

  const handleSave = async () => {
    if (!fs || !u) return;
    setSaving(true); setError('');
    try {
      await setDoc(doc(fs, 'profiles', u.uid), { name, avatar }, { merge: true });
      await updateProfile(u, { displayName: name });
      setAvatar(avatar);
      setSaving(false);
      notification.success({ message: 'Settings Saved', description: 'Your settings have been saved.' });
    } catch (e) {
      setError('Save failed: ' + (e?.message || e));
      setSaving(false);
      notification.error({ message: 'Error', description: e?.message || 'Failed to save settings' });
    }
  };

  const handleDelete = async () => {
    if (!confirm('Delete account permanently? This cannot be undone.')) return;
    try {
      await deleteUser(u);
      navigate('/login');
      notification.success({ message: 'Account Deleted', description: 'Your HAUNTERS account has been permanently deleted.' });
    } catch (e) {
      notification.error({ message: 'Error', description: e?.message || 'Failed to delete account' });
    }
  };

  const toggleSound = (enabled) => { setSoundEnabled(enabled); localStorage.setItem('soundEnabled', enabled); };
  const toggleHaptics = (enabled) => { setHapticsEnabled(enabled); localStorage.setItem('hapticsEnabled', enabled); };
  const toggleReducedMotion = (enabled) => { setReducedMotion(enabled); localStorage.setItem('reducedMotion', enabled); };
  const toggleBatterySaver = (enabled) => { setBatterySaver(enabled); localStorage.setItem('batterySaver', enabled); };
  const setGraphics = (quality) => { setGraphicsQuality(quality); localStorage.setItem('graphicsQuality', quality); };

  const avatarBlock = avatar ?
    <div style={{ display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
      <div style={{ fontSize: 12, color: 'var(--fg-muted)' }}>
        Skin {avatar.skinTone ?? 0} · Hair {avatar.hairStyle ?? 0} · Shirt {avatar.shirtStyle ?? 0} · Pants {avatar.pantsStyle ?? 0} · Shoes {avatar.shoesStyle ?? 0}
      </div>
      <Link className="btn sm g" to="/avatar">Edit Avatar</Link>
    </div> :
    <Button variant="success" size="sm" onClick={() => navigate('/avatar')}>Create Avatar</Button>;

  return (
    <div className="min-h-screen min-h-[100dvh] bg-[var(--bg-page)] text-[var(--fg-primary)]">
      <nav className="border-b border-[var(--border-primary)] bg-[var(--panel)] px-4 py-3">
        <div className="flex items-center justify-between">
          <h1 className="text-xl font-bold">Settings</h1>
          <Link className="btn ghost text-sm" to="/dashboard">Dashboard</Link>
        </div>
      </nav>

      <main className="p-4 md:p-6 max-w-2xl mx-auto">
        <div className="card p-6 text-center mb-8">
          <h2 className="text-xl font-bold mb-4">Settings</h2>
          {avatarBlock}
        </div>

        <div className="space-y-6">
          {/* Account */}
          <Card variant="elevated" padding="lg">
            <h2 className="text-lg font-bold mb-4">Account</h2>
            <div className="mb-4">
              <label className="block text-sm font-medium text-[var(--fg-muted)] mb-2">Player Name</label>
              <Input value={name} onChange={e => setName(e.target.value)} minLength={3} maxLength={20} style={{ color: 'var(--fg-primary)' }} />
            </div>
            <div className="mb-4">
              <label className="block text-sm font-medium text-[var(--fg-muted)] mb-2">Avatar</label>
              {avatarBlock}
            </div>
            <Button variant="primary" className="w-full" onClick={handleSave} disabled={saving}>
              {saving ? 'Saving…' : 'Save Changes'}
            </Button>
          </Card>

          {/* Audio */}
          <Card variant="elevated" padding="lg">
            <h2 className="text-lg font-bold mb-4">Audio</h2>
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium">Sound Effects</p>
                  <p className="text-sm text-[var(--fg-muted)]">Play sound effects during gameplay</p>
                </div>
                <Switch
                  checked={soundEnabled}
                  onChange={e => toggleSound(e.target.checked)}
                  aria-label="Sound Effects"
                />
              </div>
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium">Haptic Feedback</p>
                  <p className="text-sm text-[var(--fg-muted)]">Vibrate on eliminations and alerts</p>
                </div>
                <Switch
                  checked={hapticsEnabled}
                  onChange={e => toggleHaptics(e.target.checked)}
                  aria-label="Haptic Feedback"
                />
              </div>
            </div>
          </Card>

          {/* Display & Performance */}
          <Card variant="elevated" padding="lg">
            <h2 className="text-lg font-bold mb-4">Display & Performance</h2>
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium">Reduced Motion</p>
                  <p className="text-sm text-[var(--fg-muted)]">Reduce animations for accessibility</p>
                </div>
                <Switch
                  checked={reducedMotion}
                  onChange={e => toggleReducedMotion(e.target.checked)}
                  aria-label="Reduced Motion"
                />
              </div>
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium">Battery Saver</p>
                  <p className="text-sm text-[var(--fg-muted)]">Reduce background activity and visual effects</p>
                </div>
                <Switch
                  checked={batterySaver}
                  onChange={e => toggleBatterySaver(e.target.checked)}
                  aria-label="Battery Saver"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-[var(--fg-muted)] mb-2">Graphics Quality</label>
                <select
                  value={graphicsQuality}
                  onChange={(e) => setGraphics(e.target.value)}
                  className="w-full rounded-xl border-2 bg-[var(--panel-2)] px-4 py-3 text-[var(--fg-primary)] focus:outline-none focus:border-[var(--focus-ring)] focus:ring-2 focus:ring-[var(--focus-ring)] transition-colors"
                >
                  <option value="low">Low (Best performance)</option>
                  <option value="medium">Medium (Balanced)</option>
                  <option value="high">High (Best visuals)</option>
                </select>
              </div>
            </div>
          </Card>

          {/* Map Settings */}
          <Card variant="elevated" padding="lg">
            <h2 className="text-lg font-bold mb-4">Map</h2>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-[var(--fg-muted)] mb-2">Map Style</label>
                <select className="w-full rounded-xl border-2 bg-[var(--panel-2)] px-4 py-3 text-[var(--fg-primary)] focus:outline-none focus:border-[var(--focus-ring)] focus:ring-2 focus:ring-[var(--focus-ring)] transition-colors">
                  <option value="osm">OpenStreetMap (Default)</option>
                  <option value="satellite">Satellite (if available)</option>
                  <option value="terrain">Terrain</option>
                </select>
              </div>
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium">Show Other Players</p>
                  <p className="text-sm text-[var(--fg-muted)]">Display other players on map</p>
                </div>
                <Switch
                  checked={true}
                  onChange={() => {}}
                  aria-label="Show Other Players"
                />
              </div>
            </div>
          </Card>

          {/* Danger Zone */}
          <Card variant="danger" padding="lg">
            <h2 className="text-lg font-bold mb-4 text-[var(--danger)]">Danger Zone</h2>
            <p className="text-[var(--fg-muted)] mb-4">This action is permanent and cannot be undone.</p>
            <Button variant="danger" className="w-full" onClick={() => handleDelete()}>
              Delete Account
            </Button>
          </Card>
        </div>
      </main>
    </div>
  );
}

export default Settings;