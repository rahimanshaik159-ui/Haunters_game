import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useUser } from '../App.jsx';
import { auth } from '../services/firebase';
import { signInWithEmailAndPassword, createUserWithEmailAndPassword, sendEmailVerification, updateProfile } from 'firebase/auth';
import { doc, setDoc } from 'firebase/firestore';
import { fs } from '../services/firebase';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { Input } from '../components/ui/Input';
import { Alert } from '../components/ui/Alert';

export default function Login() {
  const navigate = useNavigate();
  const user = useUser();
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  if (user) navigate('/dashboard');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      if (isLogin) {
        await signInWithEmailAndPassword(auth, email, password);
        navigate('/dashboard');
      } else {
        if (!name.trim()) {
          setError('Please enter your name');
          setLoading(false);
          return;
        }
        const result = await createUserWithEmailAndPassword(auth, email, password);
        await updateProfile(result.user, { displayName: name });
        await sendEmailVerification(result.user);
        // Save to Firestore
        const { doc, setDoc } = await import('firebase/firestore');
        const { fs } = await import('../services/firebase');
        await setDoc(doc(fs, 'profiles', result.user.uid), {
          name,
          playerName: name,
          xp: 0,
          games: 0,
          wins: 0,
        });
        navigate('/dashboard');
      }
    } catch (err) {
      setError(err.message.replace('Firebase: ', '').replace('auth/', '').replace(/-/g, ' '));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen min-h-[100dvh] bg-[var(--bg-page)] text-[var(--fg-primary)] flex items-center justify-center px-4 py-12">
      {/* Background atmosphere */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-1/4 left-1/4 w-[400px] h-[400px] bg-[var(--haunter)]/5 rounded-full blur-[150px] animate-pulse-glow-haunter" />
        <div className="absolute bottom-1/4 right-1/4 w-[400px] h-[400px] bg-[var(--civilian)]/5 rounded-full blur-[150px] animate-pulse-glow" />
      </div>

      <div className="relative z-10 container mx-auto px-4">
        <Card variant="elevated" padding="xl" style={{ maxWidth: '420px', width: '100%' }}>
          <div className="text-center mb-8">
            <h1 className="text-3xl font-extrabold tracking-tight mb-2">
              {isLogin ? 'Welcome Back' : 'Create Account'}
            </h1>
            <p className="text-[var(--fg-muted)]">
              {isLogin ? 'Sign in to continue your hunt' : 'Create your HAUNTERS profile'}
            </p>
          </div>

          <form onSubmit={(e) => { e.preventDefault(); handleSubmit(e); }} className="space-y-4">
            {!isLogin && (
              <Input
                label="Name"
                placeholder="Enter your name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                autoFocus
              />
            )}
            <Input
              label="Email"
              type="email"
              placeholder="Enter your email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              type="email"
              autoComplete="email"
            />
            <Input
              label="Password"
              type="password"
              placeholder="Enter your password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              type="password"
              autoComplete={isLogin ? 'current-password' : 'new-password'}
              minLength={6}
            />
            {error && <Alert variant="error">{error}</Alert>}
            <Button type="submit" variant="primary" className="w-full py-3" loading={loading} disabled={loading}>
              {loading ? 'Please wait...' : (isLogin ? 'Sign In' : 'Create Account')}
            </Button>
          </form>

          <div className="mt-6 text-center">
            <p className="text-[var(--fg-muted)] text-sm">
              {isLogin ? "Don't have an account?" : 'Already have an account?'}
              <button
                type="button"
                onClick={() => { setIsLogin(!isLogin); setError(''); }}
                className="ml-2 text-[var(--civilian)] hover:text-[var(--health)] font-medium underline"
              >
                {isLogin ? 'Sign Up' : 'Sign In'}
              </button>
            </p>
            {isLogin && (
              <p className="mt-2">
                <Link to="/forgot-password" className="text-sm text-[var(--civilian)] hover:text-[var(--health)] underline">
                  Forgot password?
                </Link>
              </p>
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}

export default Login;