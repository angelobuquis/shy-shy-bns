
import React, { useState } from 'react';
import { AppState, UserRole } from '../types';

interface Props {
  state: AppState;
  updateState: (updater: (prev: AppState) => AppState) => void;
}

const AdminLogin: React.FC<Props> = ({ state, updateState }) => {
  const [user, setUser] = useState('');
  const [pass, setPass] = useState('');
  const [error, setError] = useState<string | null>(null);

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    const { adminUsername, adminPassword } = state.systemSettings;
    
    // SECURITY FIX: Trim inputs to match the trimmed username in settings
    const typedUser = user.trim();
    const targetUser = (adminUsername || 'admin').trim();
    const targetPass = (adminPassword || 'admin123');

    if (typedUser === targetUser && pass === targetPass) {
      updateState(prev => ({ ...prev, currentUser: { role: UserRole.ADMIN } }));
    } else {
      setError('Wrong ID or Password. Access denied.');
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-950 p-6">
      <div className="max-w-md w-full animate-in zoom-in-95 duration-500">
        <div className="text-center mb-12">
          <div className="w-16 h-16 bg-slate-800 rounded-2xl mx-auto mb-6 flex items-center justify-center border border-slate-700 shadow-2xl">
            <i className="fas fa-user-shield text-darkpink text-2xl"></i>
          </div>
          <h1 className="text-3xl font-black text-white tracking-tight uppercase">Admin Login</h1>
          <p className="text-slate-500 font-bold mt-2">Restricted Access Area</p>
        </div>

        <div className="bg-slate-900 rounded-[2.5rem] border border-slate-800 p-10 shadow-2xl shadow-black/50">
          {error && (
            <div className="mb-8 p-4 bg-red-500/10 border border-red-500/20 rounded-2xl text-red-500 text-xs font-bold flex items-center gap-3 animate-shake">
              <i className="fas fa-lock text-sm"></i>
              {error}
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-6">
            <div className="space-y-2">
              <label className="text-[10px] font-black uppercase tracking-widest text-slate-500 ml-1">Username</label>
              <input 
                type="text" 
                value={user} 
                onChange={e => setUser(e.target.value)}
                className="w-full px-6 py-4 bg-slate-800 border-2 border-transparent focus:border-darkpink rounded-2xl outline-none transition-all text-sm font-bold text-white placeholder:text-slate-600 shadow-inner"
                placeholder="Username" 
                required 
              />
            </div>
            <div className="space-y-2">
              <label className="text-[10px] font-black uppercase tracking-widest text-slate-500 ml-1">Password</label>
              <input 
                type="password" 
                value={pass} 
                onChange={e => setPass(e.target.value)}
                className="w-full px-6 py-4 bg-slate-800 border-2 border-transparent focus:border-darkpink rounded-2xl outline-none transition-all text-sm font-bold text-white placeholder:text-slate-600 shadow-inner"
                placeholder="Password" 
                required 
              />
            </div>
            <button className="w-full py-5 bg-darkpink hover:bg-darkpink-hover text-white rounded-2xl font-black text-sm shadow-xl transition-all transform active:scale-95 uppercase tracking-widest">
              Login To Admin
            </button>
          </form>
          
          <div className="mt-10 text-center">
            <p className="text-[10px] text-slate-600 font-bold uppercase tracking-widest">
              Secure System Node &bull; v1.2
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminLogin;
