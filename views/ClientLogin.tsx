
import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { AppState, UserRole, ClientStatus, Language } from '../types';
import { translations } from '../translations';

interface Props {
  state: AppState;
  updateState: (updater: (prev: AppState) => AppState) => void;
}

const ClientLogin: React.FC<Props> = ({ state, updateState }) => {
  const [fbName, setFbName] = useState('');
  const [msg, setMsg] = useState<{ type: 'err' | 'info'; text: string } | null>(null);

  const t = translations[state.selectedLanguage];

  const toTitleCase = (str: string) => {
    return str
      .trim()
      .toLowerCase()
      .split(/\s+/)
      .map(word => word.charAt(0).toUpperCase() + word.slice(1))
      .join(' ');
  };

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (!fbName.trim()) return;

    const formattedName = toTitleCase(fbName);
    const existing = state.clients.find(c => c.facebookName === formattedName);

    if (!existing) {
      const newClient = {
        id: Math.random().toString(36).substr(2, 9),
        facebookName: formattedName,
        status: ClientStatus.PENDING,
        createdAt: Date.now()
      };
      updateState(prev => ({ ...prev, clients: [...prev.clients, newClient] }));
      setMsg({ type: 'info', text: t.pendingMsg });
    } else {
      if (existing.status === ClientStatus.BLOCKED) {
        setMsg({ type: 'err', text: t.blockedMsg });
      } else if (existing.status === ClientStatus.PENDING) {
        setMsg({ type: 'info', text: t.notApprovedMsg });
      } else if (existing.status === ClientStatus.DECLINED) {
        setMsg({ type: 'err', text: t.declinedMsg });
      } else {
        updateState(prev => ({
          ...prev,
          currentUser: { role: UserRole.CLIENT, facebookName: existing.facebookName }
        }));
      }
    }
  };

  const sysColor = state.systemSettings.primaryColor;

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-[#fafafa] dark:bg-slate-950 p-6">
      <div className="max-w-md w-full animate-in zoom-in-95 duration-500">
        <div className="text-center mb-10">
          <div 
            className="w-20 h-20 rounded-[2rem] mx-auto mb-6 flex items-center justify-center shadow-2xl rotate-3 overflow-hidden"
            style={{ backgroundColor: sysColor }}
          >
            {state.systemSettings.avatarUrl ? (
                <img src={state.systemSettings.avatarUrl} alt="logo" className="w-full h-full object-cover" />
            ) : (
                <i className="fas fa-heart text-white text-3xl"></i>
            )}
          </div>
          <h1 className="text-4xl font-black text-slate-900 dark:text-white tracking-tighter uppercase">{state.systemSettings.systemName}</h1>
          <p className="text-slate-500 font-bold mt-2 uppercase tracking-widest text-[10px]">{t.loginTitle}</p>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-[2.5rem] shadow-2xl shadow-slate-200 dark:shadow-none border border-slate-100 dark:border-slate-800 p-10">
          {msg && (
            <div className={`mb-8 p-4 rounded-2xl text-xs font-bold flex items-center gap-3 animate-in fade-in slide-in-from-top-2 duration-300 ${msg.type === 'err' ? 'bg-red-50 text-red-600 border border-red-100' : 'bg-slate-50 text-slate-500 border border-slate-100'}`}>
              <i className={`fas ${msg.type === 'err' ? 'fa-triangle-exclamation' : 'fa-circle-info'}`}></i>
              {msg.text}
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-6">
            <div className="space-y-2">
              <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1">
                {t.fbLabel}
              </label>
              <div className="relative group">
                <i className="fab fa-facebook absolute left-5 top-1/2 -translate-y-1/2 text-slate-300 group-focus-within:text-blue-500 transition-colors pointer-events-none text-xl"></i>
                <input 
                  type="text" 
                  value={fbName} 
                  onChange={e => setFbName(e.target.value)}
                  className="w-full pl-14 pr-5 py-5 bg-slate-50 dark:bg-slate-800 border-2 border-transparent focus:border-darkpink rounded-3xl outline-none transition-all text-sm font-bold text-slate-900 dark:text-slate-100"
                  placeholder={t.fbPlaceholder} 
                  required 
                />
              </div>
            </div>
            <button 
              className="w-full py-5 text-white rounded-3xl font-black text-sm shadow-xl transition-all transform active:scale-95 uppercase tracking-widest"
              style={{ backgroundColor: sysColor }}
            >
              {t.loginBtn}
            </button>
            <div className="text-center pt-4 border-t border-slate-50 dark:border-slate-800">
              <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest leading-relaxed">
                {t.adminNotice}
              </p>
            </div>
          </form>
        </div>
      </div>
      
      <div className="mt-12 opacity-40 hover:opacity-100 transition-opacity">
        <Link to="/admin-portal" className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] flex items-center gap-2">
          <i className="fas fa-shield-halved"></i>
          {t.adminLink}
        </Link>
      </div>
    </div>
  );
};

export default ClientLogin;
