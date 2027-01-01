import { useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useUser } from '../App.jsx';
import { cfg } from '../config';
import { db, fs } from '../services/firebase';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { notification } from 'antd';

export default function Profile() {
  const u = useUser();
  const navigate = useNavigate();
  const [avatar, setAvatar] = useState(null);
  const [name, setName] = useState('');
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [m, setM] = useState('');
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
    if (!fs || !u || !setAvatar) return;
    setSaving(true); setM('');
    try {
      await setDoc(doc(fs, 'profiles', u.uid), { name, avatar }, { merge: true });
      await updateProfile(u, { displayName: name });
      setAvatar(avatar);
      setSaving(false);
      notification.success({
        message: 'Profile Updated',
        description: 'Your profile has been saved successfully.',
      });
    } catch (x) {
      setM('Save failed: ' + (x?.message || 'Unknown error'));
      setSaving(false);
      notification.error({
        message: 'Error',
        description: x?.message || 'Failed to save profile',
      });
    }
  };

  const handleDelete = async () => {
    if (!confirm('Delete account permanently?')) return;
    try {
      await deleteUser(u);
      navigate('/login');
      notification.success({
        message: 'Account Deleted',
        description: 'Your HAUNTERS account has been permanently deleted.',
      });
    } catch (x) {
      notification.error({
        message: 'Error',
        description: x?.message || 'Failed to delete account',
      });
    }
  };

  const avatarBlock = avatar ?
    <div style={{ display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
      <div style={{ fontSize: 12, color: 'var(--muted)' }}>
        Skin {avatar.skin ?? 0} · Hair {avatar.hair ?? 0} · Shirt {avatar.shirt ?? 0} · Pants {avatar.pants ?? 0} · Shoes {avatar.shoes ?? 0}
      </div>
      <Link className="btn sm g" to="/avatar">Edit Avatar</Link>
    </div> :
    <button className="btn sm g" onClick={() => navigate('/avatar')}>Create Avatar</button>;

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--text)]">
      <nav className="border-b border-[var(--border)] bg-[var(--nav)] px-4 py-3">
        <div className="flex items-center gap-4">
          <h1 className="text-xl font-bold">Profile</h1>
          <Link className="btn ghost text-sm" to="/dashboard">Dashboard</Link>
        </div>
      </nav>

      <main className="p-4 md:p-6 max-w-md mx-auto">
        <div className="card p-6 text-center">
          {avatarBlock}

          <h2 className="text-xl font-bold tracking-tight text-[var(--text)] mb-4">Profile</h2>

          <div className="mb-6">
            <label className="block text-sm font-medium text-[var(--muted)] mb-2">Player Name</label>
            {editing ? (
              <input
                value={name}
                onChange={e => setName(e.target.value)}
                minLength={3}
                maxLength={20}
                className="w-full rounded-md border border-[var(--input-border)] bg-[var(--panel-2)] px-4 py-3 text-[var(--text)] focus:outline-none focus:border-[var(--focus)] transition-colors"
                style={{ color: 'var(--text)' }}
              />
            ) : (
              <p className="text-2xl font-bold" style={{ color: 'var(--text)' }}>{name || '—'}</p>
            )}
          </div>

          <div className="mb-6">
            <h3 className="text-sm font-medium text-[var(--muted)] mb-2">Statistics</h3>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-2xl font-bold text-[var(--haunter)]" id="stat-games">{games}</p>
                <p className="text-xs text-[var(--muted)]">Games Played</p>
              </div>
              <div>
                <p className="text-2xl font-bold text-[var(--civilian)]" id="stat-wins">{wins}</p>
                <p className="text-xs text-[var(--muted)]">Wins</p>
              </div>
            </div>
          </div>

          {editing ? (
            <div className="mb-4">
              <button
                onClick={handleSave}
                className="btn-primary w-full mb-2"
                disabled={saving}
              >
                {saving ? 'Saving…' : 'Save Changes'}
              </button>
              <button
                onClick={() => setEditing(false)}
                className="btn ghost w-full"
              >
                Cancel
              </button>
            </div>
          ) : (
            <button className="btn-primary w-full mb-4">Edit Profile</button>
          )}

          <button
            className="btn ghost w-full mt-4"
            onClick={() => handleDelete()}
          >
            Delete Account
          </button>
        </div>
      </main>
    </div>
  );
}