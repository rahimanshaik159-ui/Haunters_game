import { useEffect, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useUser } from '../App.jsx';
import { auth, fs } from '../services/firebase';
import { createUserWithEmailAndPassword, signInWithEmailAndPassword, sendEmailVerification, sendPasswordResetEmail, updateProfile, deleteUser } from 'firebase/auth';
import { ref, getDoc, doc } from 'firebase/firestore';
import { notification } from 'antd';
import { ValidateRules, Rules } from 'antd/es/form';

const P = {
  login: { title: 'Login', intro: 'Welcome back! Enter your credentials to continue.', image: 'SIGN IN' },
  register: { title: 'Register', intro: 'Create your account to begin your HAUNTERS journey.', image: 'CREATE ACCOUNT' },
  about: { title: 'About Us', intro: 'HAUNTERS is a real-world, location-based multiplayer survival game that turns your surroundings into the arena.' },
};

const validateRules: ValidateRules = {
  email: [(value) => value && Rules.email(value) || 'Valid email required'],
  password: [(value) => value && value.length >= 6 || 'Password must be at least 6 characters'],
  name: [(value) => value && value.length >= 3 && value.length <= 20 || 'Name must be 3-20 characters'],
};

export default function Login() {
  const u = useUser();
  const navigate = useNavigate();
  const [mode, setMode] = useState('login');
  const [m, setM] = useState('');
  const [loading, setLoading] = useState(false);
  const [isWebview, setIsWebview] = useState(undefined);

  // Detect if running in WebView
  useEffect(() => {
    if (typeof window !== 'undefined') {
      // Simple detection: check for WebView-specific UA or features
      const ua = navigator.userAgent || '';
      setIsWebview(/webview|instagram|embedded|wkwebview|crosswalk/.test(ua));
    }
  }, []);

  useEffect(() => {
    if (u) navigate('/home');
  }, [u, navigate]);

  const { register, handleSubmit, watch, reset } = useForm({
    mode: 'onBlur',
    defaultValues: { email: '', password: '', name: '' },
    validateRules,
  });

  const go = async e => {
    e.preventDefault();
    setM('');
    const values = watch();
    setLoading(true);
    try {
      if (mode === 'login') {
        const r = await signInWithEmailAndPassword(auth, values.email, values.password);
        await updateProfile(r.user, { displayName: values.name || undefined });
        await sendEmailVerification(r.user);
        navigate('/home');
      } else {
        const r = await createUserWithEmailAndPassword(auth, values.email, values.password);
        await updateProfile(r.user, { displayName: values.name });
        await setDoc(doc(fs, 'profiles', r.user.uid), {
          name: values.name,
          playerName: values.name,
          xp: 0,
          games: 0,
          wins: 0,
          avatar: null,
        });
        await sendEmailVerification(r.user);
        navigate('/home');
      }
    } catch (x) {
      setM((x?.code || x?.message || 'Unknown error').replace('auth/', '').replace(/-/g, ' '));
    } finally {
      setLoading(false);
    }
  };

  const resetPass = async () => {
    const email = watch('email');
    if (!email) return;
    try {
      await sendPasswordResetEmail(auth, email);
      notification.open({
        message: 'Password Reset',
        description: 'A password reset email has been sent. Check your inbox.',
        type: 'success',
      });
    } catch (x) {
      notification.error({
        message: 'Error',
        description: x?.message || 'Failed to send reset email',
      });
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-[var(--bg)] to-[var(--surface-2)] text-[var(--text)]">
      <div className="max-w-md mx-auto w-full p-4 md:p-6">
        <div className="card p-8 md:p-10 flex flex-col items-center gap-6">
          <h2 className="text-2xl font-bold tracking-tight text-[var(--haunter)] mb-4">{P[mode].title}</h2>

          {mode === 'register' && (
            <div className="mb-4">
              <label className="block text-sm font-medium text-[var(--muted)] mb-2">
                {P[mode].intro}
              </label>
              <p className="text-sm text-[var(--muted)]">{P[mode].intro}</p>
            </div>
          )}

          <form onSubmit={handleSubmit(go)} className="w-full space-y-4">
            <div>
              <label htmlFor="login-email" className="block text-sm font-medium text-[var(--muted)] mb-2">
                Email
              </label>
              <input
                id="login-email"
                {...register('email', { required: true })}
                type="email"
                autoComplete="email"
                placeholder="enter your email"
                className="flex-1 rounded-md border border-[var(--input-border)] bg-[var(--panel-2)] px-4 py-3 text-[var(--text)] focus:outline-none focus:border-[var(--focus)] transition-colors"
                style={{ color: 'var(--text)' }}
              />
            </div>
            <div>
              <label htmlFor="login-password" className="block text-sm font-medium text-[var(--muted)] mb-2">
                Password
              </label>
              <input
                id="login-password"
                {...register('password', { required: true, minLength: 6 })}
                type="password"
                autoComplete="current-password"
                placeholder="enter your password"
                className="flex-1 rounded-md border border-[var(--input-border)] bg-[var(--panel-2)] px-4 py-3 text-[var(--text)] focus:outline-none focus:border-[var(--focus)] transition-colors"
                style={{ color: 'var(--text)' }}
              />
            </div>
            <div *mode="register">
              <label htmlFor="register-name" className="block text-sm font-medium text-[var(--muted)] mb-2">
                Name
              </label>
              <input
                id="register-name"
                {...register('name', { required: true, minLength: 3, maxLength: 20 })}
                placeholder="enter your name"
                className="flex-1 rounded-md border border-[var(--input-border)] bg-[var(--panel-2)] px-4 py-3 text-[var(--text)] focus:outline-none focus:border-[var(--focus)] transition-colors"
                style={{ color: 'var(--text)' }}
              />
            </div>
          </div>

          {mode === 'register' && (
            <div className="flex items-center gap-3 mt-4">
              <p className="text-sm text-[var(--muted)]">Already have an account?</p>
              <button
                onClick={() => setMode('login')}
                className="ml-2 text-[var(--cy)] hover:text-[var(--haunter)] font-medium underline"
              >
                Login
              </button>
            </div>
          )}

          {!mode === 'register' && (
            <div className="flex items-center gap-3 mt-4">
              <p className="text-sm text-[var(--muted)]">Don't have an account?</p>
              <button
                onClick={() => setMode('register')}
                className="ml-2 text-[var(--cy)] hover:text-[var(--haunter)] font-medium underline"
              >
                Register
              </button>
            </div>
          )}

          {m && (
            <div className="alert alert-error mb-4">
              <p>{m}</p>
            </div>
          )}

          {loading && (
            <div className="flex justify-center mt-4">
              <span className="loader" />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// Helper component for mode tabs
function ModeTabs({ mode, setMode }) {
  return (
    <div className="flex gap-2">
      <button
        onClick={() => setMode('login')}
        className={`border rounded-md px-4 py-2 text-sm ${
          mode === 'login' ? 'bg-[var(--haunter)] text-white' : 'border-[var(--border)] text-[var(--muted)]'
        }`}
      >
        Login
      </button>
      <button
        onClick={() => setMode('register')}
        className={`border rounded-md px-4 py-2 text-sm ${
          mode === 'register' ? 'bg-[var(--haunter)] text-white' : 'border-[var(--border)] text-[var(--muted)]'
        }`}
      >
        Register
      </button>
    </div>
  );
}
