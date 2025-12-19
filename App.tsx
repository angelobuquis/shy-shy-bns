
import React, { useState, useEffect, useRef } from 'react';
import { Routes, Route, Navigate, useNavigate, Link, useLocation } from 'react-router-dom';
import { 
  AppState, UserRole, ClientStatus, Client, 
  Transaction, TransactionType, RobloxStatus, Language 
} from './types';
import { loadStoreFromServer, saveStoreToServer, getRobloxStatus, getMLStatus, initialState } from './store';
import { translations } from './translations';

// Components
import ClientLogin from './views/ClientLogin';
import AdminLogin from './views/AdminLogin';
import AdminDashboard from './views/AdminDashboard';
import PendingRequests from './views/PendingRequests';
import ClientList from './views/ClientList';
import TransactionForm from './views/TransactionForm';
import RobloxList from './views/RobloxList';
import MLList from './views/MLList';
import ProfileSettings from './views/ProfileSettings';
import ClientDashboard from './views/ClientDashboard';

const App: React.FC = () => {
  const [state, setState] = useState<AppState>(initialState);
  const [isLoading, setIsLoading] = useState(true);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [showLogoutModal, setShowLogoutModal] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const isFirstRender = useRef(true);

  const t = translations[state.selectedLanguage];

  useEffect(() => {
    const initStore = async () => {
      const serverData = await loadStoreFromServer();
      setState(serverData);
      setIsLoading(false);
    };
    initStore();
  }, []);

  useEffect(() => {
    if (isFirstRender.current) {
      if (!isLoading) isFirstRender.current = false;
      return;
    }
    const syncData = async () => {
      await saveStoreToServer(state);
    };
    syncData();

    if (state.isDarkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
    
    document.documentElement.style.setProperty('--primary-color', state.systemSettings.primaryColor);
  }, [state, isLoading]);

  useEffect(() => {
    if (isLoading) return;
    const interval = setInterval(() => {
      setState(prev => {
        const transactionsArray = Array.isArray(prev.transactions) ? prev.transactions : [];
        const clientsArray = Array.isArray(prev.clients) ? prev.clients : [];
        
        const clientsToAutoRemove = clientsArray.filter(c => {
          if (c.status !== ClientStatus.APPROVED) return false;
          const myTrans = transactionsArray.filter(tr => tr.clientId === c.id);
          return myTrans.length > 0 && myTrans.every(tr => {
            const status = tr.type === TransactionType.ROBLOX 
              ? getRobloxStatus(tr, prev.clients) 
              : getMLStatus(tr);
            return status === 'Expired';
          });
        });

        if (clientsToAutoRemove.length === 0) return prev;

        const removedIds = clientsToAutoRemove.map(c => c.id);
        const updatedTransactions: Transaction[] = transactionsArray.map((tr: Transaction): Transaction => {
          if (removedIds.includes(tr.clientId)) {
            const status = tr.type === TransactionType.ROBLOX 
              ? getRobloxStatus(tr, prev.clients) 
              : getMLStatus(tr);
            if (status !== 'Done' && status !== 'Expired' && !tr.isCancelled) {
              return { 
                ...tr, 
                isCancelled: true, 
                statusOverride: tr.type === TransactionType.ROBLOX ? RobloxStatus.CANCELLED : 'Cancelled' 
              } as Transaction;
            }
          }
          return tr;
        });
        
        return {
          ...prev,
          clients: clientsArray.filter(c => !removedIds.includes(c.id)),
          transactions: updatedTransactions
        };
      });
    }, 60000); 
    return () => clearInterval(interval);
  }, [isLoading]);

  const handleLogoutConfirm = () => {
    setState(prev => ({ ...prev, currentUser: null }));
    setShowLogoutModal(false);
    navigate('/');
  };

  const updateState = (updater: (prev: AppState) => AppState) => {
    setState(prev => updater(prev));
  };

  const sysColor = state.systemSettings.primaryColor;
  const bgConfig = state.systemSettings.background;

  const dynamicStyles = (
    <style>{`
      .bg-custom-primary { background-color: ${sysColor}; }
      .text-custom-primary { color: ${sysColor}; }
      .border-custom-primary { border-color: ${sysColor}; }
      .focus-border-custom-primary:focus { border-color: ${sysColor}; }
      ::-webkit-scrollbar-thumb { background: ${sysColor}; }
    `}</style>
  );

  if (isLoading) {
    return (
      <div className="h-screen w-full flex flex-col items-center justify-center bg-slate-50 dark:bg-slate-950">
        <div className="w-12 h-12 border-4 border-slate-200 border-t-darkpink rounded-full animate-spin mb-4"></div>
        <p className="text-[10px] font-black uppercase tracking-[0.3em] text-slate-400">Syncing Engine...</p>
      </div>
    );
  }

  if (!state.currentUser) {
    return (
      <>
        {dynamicStyles}
        <Routes>
          <Route path="/" element={<ClientLogin state={state} updateState={updateState} />} />
          <Route path="/admin-portal" element={<AdminLogin state={state} updateState={updateState} />} />
          <Route path="*" element={<Navigate to="/" />} />
        </Routes>
      </>
    );
  }

  const isAdmin = state.currentUser.role === UserRole.ADMIN;

  const NavItem: React.FC<{ to: string; icon: string; label: string }> = ({ to, icon, label }) => {
    const active = location.pathname === to;
    return (
      <Link 
        to={to} 
        onClick={() => setIsSidebarOpen(false)}
        className={`flex items-center space-x-3 px-5 py-3.5 rounded-2xl transition-all duration-300 group ${
          active 
          ? 'text-white shadow-xl scale-[1.02]' 
          : 'text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white'
        }`}
        style={active ? { backgroundColor: sysColor } : {}}
      >
        <i className={`fas ${icon} w-5 text-center ${active ? 'text-white' : 'text-slate-400 group-hover:text-custom-primary transition-colors'}`}></i>
        <span className="font-black text-[11px] uppercase tracking-widest">{label}</span>
      </Link>
    );
  };

  return (
    <div className="flex h-screen bg-slate-50 dark:bg-slate-950 overflow-hidden font-sans relative">
      {dynamicStyles}
      {bgConfig && bgConfig.type !== 'NONE' && bgConfig.url && (
        <div className="fixed inset-0 z-0 pointer-events-none overflow-hidden" style={{ opacity: bgConfig.opacity || 0.1 }}>
          {bgConfig.type === 'IMAGE' ? (
            <img src={bgConfig.url} alt="background" className="w-full h-full object-cover" />
          ) : (
            <video src={bgConfig.url} autoPlay loop muted playsInline className="w-full h-full object-cover" />
          )}
        </div>
      )}

      {showLogoutModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 animate-in fade-in duration-200">
          <div className="absolute inset-0 bg-slate-950/60 backdrop-blur-sm" onClick={() => setShowLogoutModal(false)}></div>
          <div className="relative w-full max-w-sm bg-white dark:bg-slate-900 rounded-[2.5rem] shadow-2xl border border-slate-100 dark:border-slate-800 p-10 transform animate-in zoom-in-95">
            <div className="mb-8 text-center">
              <div className="w-16 h-16 rounded-2xl mx-auto mb-6 flex items-center justify-center text-2xl bg-red-50 dark:bg-red-950/20 text-red-600 border border-red-100">
                <i className="fas fa-right-from-bracket"></i>
              </div>
              <h3 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight mb-2 uppercase">{t.logoutTitle}</h3>
              <p className="text-slate-500 font-medium text-sm leading-relaxed">{t.logoutDesc}</p>
            </div>
            <div className="flex flex-col gap-3">
              <button onClick={handleLogoutConfirm} className="w-full py-4 bg-red-600 hover:bg-red-700 text-white rounded-2xl font-black text-[10px] uppercase tracking-widest shadow-lg"> {t.confirmLogout} </button>
              <button onClick={() => setShowLogoutModal(false)} className="w-full py-4 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 rounded-2xl font-black text-[10px] uppercase tracking-widest"> {t.cancel} </button>
            </div>
          </div>
        </div>
      )}

      <aside className={`fixed inset-y-0 left-0 w-72 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md z-50 transform transition-transform duration-500 ease-in-out lg:translate-x-0 lg:static lg:inset-auto ${isSidebarOpen ? 'translate-x-0 shadow-2xl' : '-translate-x-full'}`}>
        <div className="flex flex-col h-full border-r border-slate-200 dark:border-slate-800">
          <div className="p-8 flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl flex items-center justify-center shadow-2xl overflow-hidden" style={{ backgroundColor: sysColor }}>
              {state.systemSettings.avatarUrl ? (
                <img src={state.systemSettings.avatarUrl} alt="logo" className="w-full h-full object-cover" />
              ) : (
                <i className="fas fa-gem text-white text-xl"></i>
              )}
            </div>
            <div className="flex-1 min-w-0">
              <h1 className="text-sm font-black tracking-tight text-slate-800 dark:text-white uppercase truncate leading-none mb-1">{state.systemSettings.systemName}</h1>
              <span className="text-[9px] font-black text-custom-primary uppercase tracking-widest opacity-60">Production Node</span>
            </div>
          </div>
          
          <nav className="flex-1 overflow-y-auto px-4 py-2 space-y-1">
            {isAdmin ? (
              <>
                <p className="px-5 text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 mt-4 mb-2">Core Hub</p>
                <NavItem to="/dashboard" icon="fa-chart-pie" label="Dashboard" />
                <NavItem to="/pending" icon="fa-user-clock" label="Pending Request" />
                <NavItem to="/clients" icon="fa-user-group" label="Client List" />
                <NavItem to="/add-transaction" icon="fa-circle-plus" label="Add Transaction" />
                
                <p className="px-5 text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 mt-8 mb-2">Ledger Queues</p>
                <NavItem to="/roblox" icon="fa-cube" label="Roblox List" />
                <NavItem to="/ml" icon="fa-mobile" label="ML List" />
                
                <p className="px-5 text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 mt-8 mb-2">Control</p>
                <NavItem to="/profile" icon="fa-sliders" label="Settings & Logs" />
              </>
            ) : (
              <>
                <p className="px-5 text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 mt-4 mb-2">Client Access</p>
                <NavItem to="/shop" icon="fa-shopping-bag" label={t.dashboard} />
                <NavItem to="/profile" icon="fa-user-circle" label={t.profile} />
              </>
            )}
          </nav>

          <div className="p-6 border-t border-slate-100 dark:border-slate-800">
             <div className="text-center opacity-40">
               <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest leading-tight">Server-Synced DB</p>
               <p className="text-[8px] font-bold text-slate-300 dark:text-slate-600 uppercase mt-1 tracking-tighter">Connected to api.php</p>
             </div>
          </div>
        </div>
      </aside>

      <div className="flex-1 flex flex-col min-w-0 relative z-10">
        <header className="h-20 bg-white/80 dark:bg-slate-900/80 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 px-8 flex items-center justify-between lg:justify-end">
          <button className="lg:hidden w-12 h-12 flex items-center justify-center rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 shadow-sm" onClick={() => setIsSidebarOpen(true)}>
            <i className="fas fa-bars-staggered"></i>
          </button>
          <div className="flex items-center gap-6">
            <div className="text-right hidden sm:block">
              <p className="text-sm font-black leading-none uppercase tracking-tight">{isAdmin ? 'Administrator' : state.currentUser?.facebookName}</p>
              <p className="text-[10px] text-custom-primary font-black mt-1 uppercase tracking-widest opacity-70">
                {isAdmin ? 'System Master' : t.accessLevel}
              </p>
            </div>
            <div className="w-12 h-12 rounded-2xl flex items-center justify-center border-4 border-white dark:border-slate-800 shadow-xl overflow-hidden" style={{ backgroundColor: sysColor }}>
              {state.systemSettings.avatarUrl ? <img src={state.systemSettings.avatarUrl} alt="avatar" className="w-full h-full object-cover" /> : <i className="fas fa-user-shield text-white text-xl"></i>}
            </div>
          </div>
        </header>

        <main className="flex-1 overflow-y-auto p-6 sm:p-10">
          <div className="max-w-7xl mx-auto">
            <Routes>
              {isAdmin ? (
                <>
                  <Route path="/dashboard" element={<AdminDashboard state={state} updateState={updateState} />} />
                  <Route path="/pending" element={<PendingRequests state={state} updateState={updateState} />} />
                  <Route path="/clients" element={<ClientList state={state} updateState={updateState} />} />
                  <Route path="/add-transaction" element={<TransactionForm state={state} updateState={updateState} />} />
                  <Route path="/edit-transaction/:id" element={<TransactionForm state={state} updateState={updateState} isEdit />} />
                  <Route path="/roblox" element={<RobloxList state={state} updateState={updateState} />} />
                  <Route path="/ml" element={<MLList state={state} updateState={updateState} />} />
                  <Route path="/profile" element={<ProfileSettings state={state} updateState={updateState} onLogout={() => setShowLogoutModal(true)} />} />
                  <Route path="*" element={<Navigate to="/dashboard" />} />
                </>
              ) : (
                <>
                  <Route path="/shop" element={<ClientDashboard state={state} />} />
                  <Route path="/profile" element={<ProfileSettings state={state} updateState={updateState} onLogout={() => setShowLogoutModal(true)} />} />
                  <Route path="*" element={<Navigate to="/shop" />} />
                </>
              )}
            </Routes>
          </div>
        </main>
      </div>
    </div>
  );
};

export default App;
