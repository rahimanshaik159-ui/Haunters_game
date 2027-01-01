import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useUser } from '../App.jsx';
import { cfg } from '../config';
import { db, fs } from '../services/firebase';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { ref, get, set } from 'firebase/database';
import { joinRoom } from '../services/matchV2.js';

export default function JoinGame() {
  const u = useUser();
  const navigate = useNavigate();
  const [sp] = useSearchParams();
  const [code, setCode] = useState((sp.get('code') || '').toUpperCase());
  const [pw, setPw] = useState('');
  const [m, setM] = useState('');
  const [avatar, setAvatar] = useState(null);

  useEffect(() => {
    if (!fs || !u) return;
    getDoc(doc(fs, 'profiles', u.uid)).then(s => {
      if (s.exists() && s.data().avatar) setAvatar(s.data().avatar);
    }).catch(() => {});
  }, [u]);

  const go = async e => {
    e.preventDefault(); setM('');
    const id = code.trim().toUpperCase();
    try {
      await joinRoom(db, id, u, avatar, pw);
      navigate(`/game/${id}`);
    } catch (x) { setM(x?.message || 'Error joining game'); }
  };

  return (
    <form onSubmit={go} className="min-h-screen bg-[var(--bg)] text-[var(--text)] flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <nav className="mb-6 flex items-center justify-between">
          <h1 className="text-xl font-bold">HAUNTERS</h1>
          <Link className="btn ghost text-sm" to="/dashboard">← Back</Link>
        </nav>

        <div className="text-center mb-8">
          <h2 className="text-2xl font-bold tracking-tight text-[var(--text)]">Join Game</h2>
          <p className="text-[var(--muted)] mt-2">Enter the game code to join a match</p>
        </div>

        <div className="card p-6 space-y-4">
          <div>
            <label className="block text-sm font-medium text-[var(--muted)] mb-2">Game ID</label>
            <input
              value={code}
              onChange={e => setCode(e.target.value.toUpperCase())}
              maxLength={5}
              placeholder="HN7K3"
              required
              className="w-full rounded-md border border-[var(--input-border)] bg-[var(--panel-2)] px-4 py-3 text-[var(--text)] text-center text-lg tracking-widest focus:outline-none focus:border-[var(--focus)] transition-colors"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-[var(--muted)] mb-2">Password (if private)</label>
            <input
              value={pw}
              onChange={e => setPw(e.target.value)}
              type="password"
              className="w-full rounded-md border border-[var(--input-border)] bg-[var(--panel-2)] px-4 py-3 text-[var(--text)] focus:outline-none focus:border-[var(--focus)] transition-colors"
            />
          </div>

          {m && <div className="alert alert-error"><p>{m}</p></div>}

          <button type="submit" className="btn-primary w-full py-3 mt-2">Join</button>
        </div>
      </div>
    </form>
  );
}
