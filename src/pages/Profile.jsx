import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useUser } from '../App.jsx';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { Avatar } from '../components/ui/Avatar';
import { Input } from '../components/ui/Input';
import { Alert } from '../components/ui/Alert';

export default function Profile() {
  const u = useUser();
  const navigate = useNavigate();
  const [avatar, setAvatar] = useState(null);
  const [name, setName] = useState('');
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [wins, setWins] = useState(0);
  const [games, setGames] = useState(0);

  useEffect(() => {
    if (!fs || !u) return;
    getDoc(doc(fs, 'profiles', u.uid)).then(s => {
      if (s.exists()) {
        const data = s.data();
        setName(data.playerName || data.name || '');
        setAvatar(data.avatar || null);
        setWins(data.wins || 0);
        setGames(data.games || 0);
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
      notification.success({ message: 'Profile Updated', description: 'Your profile has been saved successfully.' });
    } catch (e) {
      setError('Save failed: ' + (e?.message || e));
      setSaving(false);
      notification.error({ message: 'Error', description: e?.message || 'Failed to save profile' });
    }
  };

  const handleDelete = async () => {
    if (!confirm('Delete account permanently?')) return;
    try {
      await deleteUser(u);
      navigate('/login');
      notification.success({ message: 'Account Deleted', description: 'Your HAUNTERS account has been permanently deleted.' });
    } catch (e) {
      notification.error({ message: 'Error', description: e?.message || 'Failed to delete account' });
    }
  };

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
          <h1 className="text-xl font-bold">Profile</h1>
          <Link className="btn ghost text-sm" to="/dashboard">Dashboard</Link>
        </div>
      </nav>

      <main className="p-4 md:p-6 max-w-md mx-auto">
        <div className="card p-6 text-center">
          {avatarBlock}

          <h2 className="text-xl font-bold tracking-tight text-[var(--fg-primary)] mb-4">Profile</h2>

          <div className="mb-6">
            <label className="block text-sm font-medium text-[var(--fg-muted)] mb-2">Player Name</label>
            {editing ? (
              <Input
                value={name}
                onChange={e => setName(e.target.value)}
                minLength={3}
                maxLength={20}
                style={{ color: 'var(--fg-primary)' }}
              />
            ) : (
              <p className="text-2xl font-bold" style={{ color: 'var(--fg-primary)' }}>{name || '—'}</p>
            )}
          </div>

          <div className="mb-6">
            <h3 className="text-sm font-medium text-[var(--fg-muted)] mb-2">Statistics</h3>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-2xl font-bold text-[var(--haunter)]" id="stat-games">{games}</p>
                <p className="text-xs text-[var(--fg-muted)]">Games Played</p>
              </div>
              <div>
                <p className="text-2xl font-bold text-[var(--civilian)]" id="stat-wins">{wins}</p>
                <p className="text-xs text-[var(--fg-muted)]">Wins</p>
              </div>
            </div>
          </div>

          {editing ? (
            <div className="mb-4">
              <Button
                onClick={handleSave}
                className="btn-primary w-full mb-2"
                disabled={saving}
              >
                {saving ? 'Saving…' : 'Save Changes'}
              </Button>
              <Button
                variant="ghost"
                onClick={() => setEditing(false)}
                className="w-full"
              >
                Cancel
              </Button>
            </div>
          ) : (
            <Button className="btn-primary w-full mb-4">Edit Profile</Button>
          )}

          <Button
            className="btn ghost w-full mt-4"
            onClick={() => handleDelete()}
          >
            Delete Account
          </Button>
        </div>
      </main>
    </div>
  );
}

export default Profile;