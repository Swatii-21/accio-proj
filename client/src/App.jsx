import { useEffect, useState } from 'react';
import { Link, Route, Routes, useNavigate } from 'react-router-dom';
import { api } from './api.js';

function Scoreboard() {
  const [match, setMatch] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => {
    const load = () => api.get('/matches')
      .then((r) => { setMatch(r.data.matches[0]); setError(''); })
      .catch(() => setError('Cannot reach the server. Retrying.'));
    load();
    const id = setInterval(load, 3000);
    return () => clearInterval(id);
  }, []);
  if (error) return <p role="alert">{error}</p>;
  if (!match) return <p>Loading match…</p>;
  const batting = match.teams[(match.innings || 1) - 1];
  const balls = match.legalBalls || 0;
  return (
    <section aria-live="polite" className="rounded-lg bg-emerald-900 p-5">
      <p>{match.teams.join(' vs ')}</p>
      <p className="text-4xl font-bold">{batting} {match.currentScore || 0}/{match.totalWickets || 0}</p>
      <p>Overs {Math.floor(balls / 6)}.{balls % 6}, run rate {balls ? (match.currentScore * 6 / balls).toFixed(2) : '0.00'}</p>
    </section>
  );
}

function Auth() {
  const [signup, setSignup] = useState(false);
  const [message, setMessage] = useState('');
  const navigate = useNavigate();
  const submit = async (e) => {
    e.preventDefault();
    try {
      const { data } = await api.post(`/auth/${signup ? 'signup' : 'login'}`, Object.fromEntries(new FormData(e.target)));
      sessionStorage.setItem('token', data.token);
      navigate('/');
    } catch (err) {
      setMessage(err.response?.data?.error || 'Cannot reach the server');
    }
  };
  const field = (name, type, label) => (
    <label className="block">{label}
      <input name={name} type={type} required className="mt-1 w-full rounded border border-slate-500 p-2" />
    </label>
  );
  return (
    <form onSubmit={submit} className="space-y-3">
      {signup && field('name', 'text', 'Name')}
      {field('email', 'email', 'Email')}
      {field('password', 'password', 'Password')}
      <p role="alert">{message}</p>
      <button className="rounded bg-amber-400 px-4 py-2 text-slate-900">{signup ? 'Sign up' : 'Log in'}</button>
      <button type="button" onClick={() => setSignup(!signup)} className="ml-3 underline">
        {signup ? 'I have an account' : 'Create an account'}
      </button>
    </form>
  );
}

export default function App() {
  return (
    <main className="min-h-screen bg-slate-900 p-4 text-white">
      <div className="mx-auto max-w-xl space-y-4">
        <header className="flex justify-between"><Link to="/" className="text-xl font-bold">Krikbuzz Live</Link><Link to="/login">Log in</Link></header>
        <Routes><Route path="/" element={<Scoreboard />} /><Route path="/login" element={<Auth />} /></Routes>
      </div>
    </main>
  );
}
