
import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AppState, TransactionType, RobloxTransaction, UserRole, RobloxStatus, ActivityLog } from '../types';
import { getRobloxStatus } from '../store';

interface Props {
  state: AppState;
  updateState: (updater: (prev: AppState) => AppState) => void;
}

const RobloxList: React.FC<Props> = ({ state, updateState }) => {
  const navigate = useNavigate();
  const isAdmin = state.currentUser?.role === UserRole.ADMIN;
  const [activeFilter, setActiveFilter] = useState<string>('ALL');
  const [searchTerm, setSearchTerm] = useState('');
  const [notification, setNotification] = useState<string | null>(null);

  const [deleteConfirm, setDeleteConfirm] = useState<{ isOpen: boolean; id: string | null; name: string | null }>({
    isOpen: false, id: null, name: null
  });

  let transactions = (state.transactions || [])
    .filter((t): t is RobloxTransaction => t.type === TransactionType.ROBLOX)
    .filter(t => isAdmin || !t.isCancelled);

  if (searchTerm) {
    const term = searchTerm.toLowerCase();
    transactions = transactions.filter(t => t.robloxUsername.toLowerCase().includes(term) || t.clientName.toLowerCase().includes(term));
  }

  if (activeFilter !== 'ALL') {
    transactions = transactions.filter(t => getRobloxStatus(t, state.clients) === activeFilter);
  }

  const showNotification = (msg: string) => {
    setNotification(msg);
    setTimeout(() => setNotification(null), 3000);
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case RobloxStatus.PROCESSING: return 'bg-amber-50 text-amber-600 border-amber-100';
      case RobloxStatus.UNPENDING: return 'bg-indigo-50 text-indigo-600 border-indigo-100';
      case RobloxStatus.DONE: return 'bg-emerald-50 text-emerald-600 border-emerald-100';
      case RobloxStatus.DELAY: return 'bg-rose-50 text-rose-600 border-rose-100';
      default: return 'bg-slate-50 text-slate-500 border-slate-100';
    }
  };

  const handleDelete = () => {
    const { id, name } = deleteConfirm;
    if (!id) return;
    updateState(prev => ({
      ...prev,
      transactions: prev.transactions.filter(t => t.id !== id),
      activityLogs: [{ id: Math.random().toString(36).substr(2, 9), action: 'DELETE_TRANSACTION', targetName: name || 'Order', details: 'Purged', timestamp: Date.now(), adminName: 'Admin' }, ...prev.activityLogs]
    }));
    showNotification(`Deleted record for ${name}`);
    setDeleteConfirm({ isOpen: false, id: null, name: null });
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-500 relative">
      {notification && (
        <div className="fixed top-24 right-8 z-[100] bg-slate-900 text-white px-8 py-4 rounded-2xl shadow-2xl animate-in slide-in-from-right-10">
          <p className="text-[10px] font-black uppercase tracking-widest">{notification}</p>
        </div>
      )}

      {deleteConfirm.isOpen && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center bg-slate-950/70 backdrop-blur-sm p-6">
          <div className="w-full max-w-sm bg-white dark:bg-slate-900 rounded-[3rem] p-10 text-center shadow-2xl animate-in zoom-in-95">
             <i className="fas fa-trash-alt text-red-500 text-4xl mb-6"></i>
             <h3 className="text-2xl font-black mb-2 dark:text-white uppercase">Purge Transaction?</h3>
             <p className="text-slate-500 text-sm mb-8 font-medium">Permanently remove the Roblox order for {deleteConfirm.name}?</p>
             <div className="flex gap-4">
                <button onClick={() => setDeleteConfirm({ isOpen: false, id: null, name: null })} className="flex-1 py-4 bg-slate-100 rounded-2xl font-black text-xs uppercase text-slate-500">Cancel</button>
                <button onClick={handleDelete} className="flex-1 py-4 bg-red-600 rounded-2xl font-black text-xs uppercase text-white">Delete</button>
             </div>
          </div>
        </div>
      )}

      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-8">
        <div>
          <h1 className="text-4xl font-black text-slate-900 dark:text-white uppercase tracking-tight">Roblox Queue</h1>
          <p className="text-slate-500 text-sm font-medium mt-1">Status of active and historical robux shipments.</p>
        </div>
        <div className="flex gap-4">
           <div className="relative group">
              <i className="fas fa-search absolute left-5 top-1/2 -translate-y-1/2 text-slate-400"></i>
              <input 
                type="text" 
                placeholder="Search usernames..." 
                value={searchTerm} 
                onChange={e => setSearchTerm(e.target.value)}
                className="pl-14 pr-6 py-4 bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-2xl outline-none focus:border-custom-primary transition-all font-bold text-sm"
              />
           </div>
           {isAdmin && (
             <button onClick={() => navigate('/add-transaction')} className="bg-custom-primary text-white px-8 py-4 rounded-2xl font-black text-xs uppercase tracking-widest shadow-xl">Add Entry</button>
           )}
        </div>
      </div>

      <div className="flex gap-3 overflow-x-auto pb-2 custom-scrollbar">
        {['ALL', RobloxStatus.PROCESSING, RobloxStatus.UNPENDING, RobloxStatus.DONE, RobloxStatus.DELAY].map(f => (
          <button key={f} onClick={() => setActiveFilter(f)} className={`px-6 py-3 rounded-2xl font-black text-[10px] uppercase tracking-widest border transition-all ${activeFilter === f ? 'bg-custom-primary text-white border-custom-primary shadow-lg' : 'bg-white dark:bg-slate-800 text-slate-400 border-slate-100 dark:border-slate-700'}`}>
            {f === 'ALL' ? 'Total Ledger' : f}
          </button>
        ))}
      </div>

      <div className="bg-white dark:bg-slate-900 rounded-[3rem] border border-slate-100 dark:border-slate-800 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left min-w-[900px]">
            <thead className="bg-slate-50/50 dark:bg-slate-800/50 border-b border-slate-100 dark:border-slate-800">
              <tr className="text-[10px] font-black text-slate-400 uppercase tracking-widest">
                <th className="px-10 py-6">Customer</th>
                <th className="px-6 py-6">Payload</th>
                <th className="px-6 py-6">Status</th>
                <th className="px-6 py-6">Ledger Price</th>
                {isAdmin && <th className="px-10 py-6 text-right">Action</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50 dark:divide-slate-800 font-bold">
              {transactions.map(t => {
                const status = getRobloxStatus(t, state.clients);
                return (
                  <tr key={t.id} className="group hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-all">
                    <td className="px-10 py-6">
                      <div className="flex items-center gap-4">
                        <div className="w-10 h-10 rounded-xl bg-pink-50 dark:bg-slate-800 text-custom-primary flex items-center justify-center font-black text-xs">{t.clientName.charAt(0)}</div>
                        <div>
                          <p className="text-slate-900 dark:text-white uppercase text-xs">{t.clientName}</p>
                          <p className="text-[10px] text-slate-400 font-black tracking-widest uppercase mt-0.5">@{t.robloxUsername}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-6">
                       <span className="text-lg font-black text-slate-800 dark:text-slate-200">{t.amount.toLocaleString()}</span>
                       <span className="ml-1 text-[10px] text-slate-400 uppercase">Robux</span>
                    </td>
                    <td className="px-6 py-6">
                      <span className={`px-4 py-2 rounded-xl text-[10px] font-black uppercase border flex items-center gap-2 w-fit ${getStatusColor(status)}`}>
                        {status === 'Processing' && <div className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse"></div>}
                        {status}
                      </span>
                    </td>
                    <td className="px-6 py-6 text-custom-primary font-black">₱{t.price.toLocaleString()}</td>
                    {isAdmin && (
                      <td className="px-10 py-6 text-right">
                        <div className="flex items-center justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                          <button onClick={() => navigate(`/edit-transaction/${t.id}`)} className="w-10 h-10 rounded-xl bg-slate-50 dark:bg-slate-800 text-slate-500 hover:text-custom-primary flex items-center justify-center transition-all"><i className="fas fa-edit text-xs"></i></button>
                          <button onClick={() => setDeleteConfirm({ isOpen: true, id: t.id, name: t.clientName })} className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-400 hover:text-red-500 flex items-center justify-center transition-all"><i className="fas fa-trash-alt text-xs"></i></button>
                        </div>
                      </td>
                    )}
                  </tr>
                );
              })}
              {transactions.length === 0 && (
                <tr>
                  <td colSpan={5} className="py-24 text-center opacity-30">
                    <p className="text-[10px] font-black uppercase tracking-[0.2em]">Zero records found</p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default RobloxList;
