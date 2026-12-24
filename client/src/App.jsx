import { useState } from 'react';
import { Link, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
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
      sessionStorage.setItem('name', data.user.name);
      navigate('/');
    } catch (err) {
      setMessage(err.response?.data?.error || 'Cannot reach the server');
    }
  };
  const field = (name, type, text) => (
    <label className="block">{text}<input name={name} type={type} required className="field mt-1" /></label>
  );
  return (
    <form onSubmit={submit} className="panel mx-auto mt-10 max-w-sm space-y-4">
      <h1 className="text-2xl font-bold">{signup ? 'Create your account' : 'Log in'}</h1>
      {signup && field('name', 'text', 'Name')}
      {field('email', 'email', 'Email')}
      {field('password', 'password', 'Password')}
      <p role="alert" className="text-red-400">{message}</p>
      <button className="btn w-full">{signup ? 'Sign up' : 'Log in'}</button>
      <button type="button" onClick={() => setSignup(!signup)} className="underline">
        {signup ? 'I have an account' : 'Create an account'}
      </button>
    </form>
  );
}

export default function App() {
  const navigate = useNavigate();
  useLocation();
  const name = sessionStorage.getItem('name');
  const link = 'rounded-lg px-3 py-2 whitespace-nowrap hover:bg-blue-600';
  return (
    <div className="w-full lg:flex">
      <aside className="flex items-center gap-3 overflow-x-auto p-4 lg:sticky lg:top-0 lg:h-screen lg:w-56 lg:shrink-0 lg:border-r lg:border-[#223260] lg:bg-gradient-to-b lg:from-[#0d1b45] lg:to-[#060d22] lg:flex-col lg:items-stretch">
        <Link to="/" className="mr-2 text-2xl leading-tight font-bold italic">Krikbuzz <span className="text-yellow-400">Live</span></Link>
        <nav className="flex gap-1 lg:mt-4 lg:flex-col">
          <Link to="/" className={`${link} bg-blue-600`}>🏏 Live match</Link>
          <a href="#leaderboard" className={link}>🏆 Leaderboard</a>
          <a href="#ask" className={link}>✨ Ask the Match</a>
        </nav>
        <div className="ml-auto lg:mt-auto lg:ml-0">
          {name ? (
            <>
              <p className="hidden font-semibold lg:block">{name}</p>
              <button className="underline" onClick={() => { sessionStorage.clear(); navigate('/'); }}>Log out</button>
            </>
          ) : <Link to="/login" className="btn inline-block">Log in</Link>}
        </div>
      </aside>
      <main className="min-w-0 flex-1 p-3">
        <Routes><Route path="/" element={<Scoreboard />} /><Route path="/login" element={<Auth />} /></Routes>
      </main>
    </div>
  );
}
