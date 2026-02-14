import React, { useState } from 'react';
import { Button } from './Button';
import { Rocket, ShieldCheck, UserPlus, LogIn, AlertTriangle } from 'lucide-react';

interface AuthScreenProps {
  onLogin: (username: string) => void;
}

export const AuthScreen: React.FC<AuthScreenProps> = ({ onLogin }) => {
  const [isRegistering, setIsRegistering] = useState(false);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);

  const handleAuth = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!username || !password) {
      setError("Please enter both username and password.");
      return;
    }

    const users = JSON.parse(localStorage.getItem('st_users') || '{}');

    if (isRegistering) {
      if (users[username]) {
        setError("Username already taken.");
        return;
      }
      // Register
      users[username] = { password }; // In a real app, hash this!
      localStorage.setItem('st_users', JSON.stringify(users));
      onLogin(username);
    } else {
      // Login
      if (!users[username] || users[username].password !== password) {
        setError("Invalid username or password.");
        return;
      }
      onLogin(username);
    }
  };

  return (
    <div className="min-h-screen bg-black flex flex-col items-center justify-center p-6 relative overflow-hidden">
      {/* Background Ambience */}
      <div className="absolute inset-0 bg-[url('https://images.unsplash.com/photo-1462331940025-496dfbfc7564?q=80&w=2000')] bg-cover opacity-20 animate-pulse-slow"></div>
      <div className="absolute inset-0 bg-gradient-to-b from-transparent to-black"></div>
      
      <div className="relative z-10 w-full max-w-sm">
        <div className="text-center mb-10">
          <div className="inline-block p-4 rounded-full bg-blue-900/30 border border-blue-500/50 mb-4 shadow-[0_0_30px_rgba(59,130,246,0.3)]">
            <Rocket size={48} className="text-blue-400" />
          </div>
          <h1 className="text-4xl font-display font-bold text-white tracking-widest neon-text">
            STELLAR<br/>TRADER
          </h1>
          <p className="text-blue-400 font-mono text-sm tracking-[0.3em] mt-2">GEMINI HORIZONS</p>
        </div>

        <div className="bg-slate-900/80 border border-slate-700 backdrop-blur-md rounded-xl p-6 shadow-2xl">
          <div className="flex gap-2 mb-6 bg-slate-800/50 p-1 rounded-lg">
            <button 
              onClick={() => { setIsRegistering(false); setError(null); }}
              className={`flex-1 py-2 text-xs font-bold uppercase tracking-wider rounded transition-all ${!isRegistering ? 'bg-blue-600 text-white shadow-lg' : 'text-slate-400 hover:text-white'}`}
            >
              Login
            </button>
            <button 
              onClick={() => { setIsRegistering(true); setError(null); }}
              className={`flex-1 py-2 text-xs font-bold uppercase tracking-wider rounded transition-all ${isRegistering ? 'bg-blue-600 text-white shadow-lg' : 'text-slate-400 hover:text-white'}`}
            >
              Register
            </button>
          </div>

          <form onSubmit={handleAuth} className="space-y-4">
            <div>
              <label className="block text-xs font-mono text-slate-400 uppercase mb-1">Callsign (Username)</label>
              <input 
                type="text" 
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="w-full bg-black/50 border border-slate-700 rounded p-3 text-white focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500 font-mono"
                placeholder="CMDR_NAME"
              />
            </div>
            
            <div>
              <label className="block text-xs font-mono text-slate-400 uppercase mb-1">Access Code (Password)</label>
              <input 
                type="password" 
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full bg-black/50 border border-slate-700 rounded p-3 text-white focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500 font-mono"
                placeholder="••••••••"
              />
            </div>

            {error && (
              <div className="flex items-center gap-2 text-red-400 text-xs bg-red-950/30 p-2 rounded border border-red-900/50">
                <AlertTriangle size={14} />
                {error}
              </div>
            )}

            <Button fullWidth type="submit" variant="primary" className="mt-4">
              {isRegistering ? (
                <span className="flex items-center justify-center gap-2"><UserPlus size={18} /> Initialize Profile</span>
              ) : (
                <span className="flex items-center justify-center gap-2"><LogIn size={18} /> Authenticate</span>
              )}
            </Button>
          </form>
        </div>

        <p className="text-center text-slate-600 text-[10px] mt-6 font-mono">
          SECURE CONNECTION ESTABLISHED // V1.0.6 (FLAT_FIX)
        </p>
      </div>
    </div>
  );
};