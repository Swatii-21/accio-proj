import { useState } from 'react';
import { Link, Route, Routes, useNavigate } from 'react-router-dom';
import { api } from './api.js';
import Scoreboard from './Scoreboard.jsx';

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
