
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { AppState, TransactionType, MLTransaction, UserRole, ActivityLog, PaymentStatus } from '../types';
import { getMLStatus } from '../store';

interface Props {
  state: AppState;
  updateState: (updater: (prev: AppState) => AppState) => void;
}

const MLList: React.FC<Props> = ({ state, updateState }) => {
  const navigate = useNavigate();
  const isAdmin = state.currentUser?.role === UserRole.ADMIN;
  const [activeFilter, setActiveFilter] = useState<string>(isAdmin ? 'ALL' : 'Processing');
  const [searchTerm, setSearchTerm] = useState('');
  const [notification, setNotification] = useState<string | null>(null);

  const [deleteConfirm, setDeleteConfirm] = useState<{ isOpen: boolean; id: string | null; name: string | null }>({
    isOpen: false,
    id: null,
    name: null
  });
  
  let transactions = (state.transactions || [])
    .filter((t): t is MLTransaction => t.type === TransactionType.ML)
    .filter(t => isAdmin || !t.isCancelled);

  // Apply Search
  if (searchTerm) {
    const term = searchTerm.toLowerCase();
    transactions = transactions.filter(t => 
      t.ign.toLowerCase().includes(term) ||
      t.mlId.includes(term) ||
      t.clientName.toLowerCase().includes(term) ||
      t.mlType.toLowerCase().includes(term)
    );
  }

  // Apply Filter
  if (activeFilter !== 'ALL') {
    transactions = transactions.filter(t => getMLStatus(t) === activeFilter);
  }

  const showNotification = (msg: string) => {
    setNotification(msg);
    setTimeout(() => setNotification(null), 3000);
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'Processing': return 'bg-amber-50 text-amber-600 border-amber-100 dark:bg-amber-900/10 dark:text-amber-500';
      case 'Done': return 'bg-emerald-50 text-emerald-600 border-emerald-100 dark:bg-emerald-900/10 dark:text-emerald-400';
      case 'Cancelled': return 'bg-slate-200 text-slate-600 border-slate-300 dark:bg-slate-800 dark:text-slate-400';
      default: return 'bg-slate-50 text-slate-500 border-slate-100';
    }
  };

  const FilterButton = ({ filter, label, icon }: { filter: string, label: string, icon: string }) => (
    (!isAdmin && filter === 'ALL') ? null : (
      <button 
        onClick={() => setActiveFilter(filter)}
        className={`flex items-center gap-2 px-6 py-3 rounded-2xl font-black text-[10px] uppercase tracking-widest transition-all border ${
          activeFilter === filter 
          ? 'bg-darkpink text-white border-darkpink shadow-lg scale-105' 
          : 'bg-white dark:bg-slate-800 text-slate-400 border-slate-100 dark:border-slate-700 hover:text-darkpink'
        }`}
      >
        <i className={`fas ${icon}`}></i>
        {label}
      </button>
    )
  );

  return (
    <div className="space-y-8 animate-in fade-in duration-500 relative">
      {notification && (
        <div className="fixed top-24 right-8 z-[60] animate-in fade-in slide-in-from-right-4 duration-300">
          <div className="bg-slate-900 dark:bg-slate-800 text-white px-6 py-4 rounded-2xl shadow-2xl flex items-center gap-3 border border-slate-700">
            <i className="fas fa-circle-check text-emerald-400"></i>
            <span className="text-xs font-black uppercase tracking-tight text-white">{notification}</span>
          </div>
        </div>
      )}

      {/* Delete Modal */}
      {deleteConfirm.isOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/60 backdrop-blur-sm p-6">
           <div className="w-full max-w-md bg-white dark:bg-slate-900 rounded-[2.5rem] p-10 text-center shadow-2xl border border-slate-100 dark:border-slate-800">
              <i className="fas fa-trash-can text-red-500 text-4xl mb-6"></i>
              <h3 className="text-2xl font-black mb-2 dark:text-white uppercase">PURGE ORDER?</h3>
              <p className="text-slate-500 text-sm mb-8">Delete the transaction for {deleteConfirm.name} permanently?</p>
              <div className="flex gap-4">
                 <button onClick={() => setDeleteConfirm({ isOpen: false, id: null, name: null })} className="flex-1 py-4 bg-slate-100 dark:bg-slate-800 rounded-2xl font-black text-xs uppercase text-slate-500">No, Back</button>
                 <button onClick={() => {
                   const { id, name } = deleteConfirm;
                   updateState(prev => ({ 
                     ...prev, 
                     transactions: prev.transactions.filter(t => t.id !== id),
                     activityLogs: [{ id: Math.random().toString(36).substr(2, 9), action: 'DELETE_TRANSACTION', targetName: name || 'ML', details: 'Purged', timestamp: Date.now(), adminName: 'Admin' }, ...prev.activityLogs]
                   }));
                   showNotification(`ML Order for ${name} removed.`);
                   setDeleteConfirm({ isOpen: false, id: null, name: null });
                 }} className="flex-1 py-4 bg-red-600 rounded-2xl font-black text-xs uppercase text-white">Yes, Purge</button>
              </div>
           </div>
        </div>
      )}

      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-8">
        <div>
          <h1 className="text-4xl font-black text-slate-900 dark:text-white tracking-tight leading-none uppercase">ML Hub</h1>
          <p className="text-slate-500 font-medium text-sm mt-1">
            {isAdmin ? 'Manage skins, starlights, and emotes.' : 'Active shop transaction tracker.'}
          </p>
        </div>
        
        <div className="flex flex-col md:flex-row gap-4">
           <div className="relative group w-full md:w-80">
              <i className="fas fa-search absolute left-5 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-darkpink transition-colors"></i>
              <input 
                type="text"
                placeholder="Search IGN, ID, or Type..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-14 pr-5 py-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl outline-none focus:border-darkpink transition-all font-bold text-sm shadow-sm"
              />
           </div>
           {isAdmin && (
            <button onClick={() => navigate('/add-transaction')} className="bg-darkpink text-white px-8 py-4 rounded-2xl font-black text-xs uppercase tracking-widest shadow-xl hover:-translate-y-1 transition-all">
              New ML Entry
            </button>
           )}
        </div>
      </div>

      <div className="flex flex-wrap gap-3 overflow-x-auto pb-2 scrollbar-hide">
        <FilterButton filter="ALL" label="Entire Inventory" icon="fa-list" />
        <FilterButton filter="Processing" label="In-Progress" icon="fa-spinner" />
        <FilterButton filter="Done" label="Completed" icon="fa-check-double" />
        {isAdmin && <FilterButton filter="Cancelled" label="Discarded" icon="fa-ban" />}
      </div>

      <div className="bg-white dark:bg-slate-900 rounded-[2.5rem] border border-slate-100 dark:border-slate-800 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left min-w-[1000px]">
            <thead className="bg-slate-50/50 dark:bg-slate-800/50 border-b border-slate-100 dark:border-slate-800">
              <tr className="text-[10px] font-black text-slate-400 uppercase tracking-widest">
                <th className="px-8 py-6">Order Details</th>
                <th className="px-6 py-6">Account Metadata</th>
                <th className="px-6 py-6">Status</th>
                <th className="px-6 py-6">Collections</th>
                <th className="px-6 py-6">Price</th>
                {isAdmin && <th className="px-8 py-6 text-right">Action</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50 dark:divide-slate-800">
              {transactions.map(t => {
                const status = getMLStatus(t);
                return (
                  <tr key={t.id} className="group hover:bg-slate-50/50 dark:hover:bg-slate-800/50 transition-all duration-300">
                    <td className="px-8 py-7">
                      <div className="flex items-center gap-4">
                        <div className="w-12 h-12 rounded-xl bg-purple-50 dark:bg-purple-900/10 text-purple-600 flex items-center justify-center font-black">
                          {t.mlType.charAt(0)}
                        </div>
                        <div>
                          <p className="font-black text-slate-900 dark:text-slate-100">{t.clientName}</p>
                          <p className="text-[10px] text-slate-400 font-bold uppercase tracking-tight">{t.mlType}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-7">
                       <p className="font-bold text-slate-700 dark:text-slate-300">{t.ign}</p>
                       <p className="text-[10px] text-slate-400 font-mono mt-0.5">{t.mlId} <span className="text-slate-300">({t.serverId})</span></p>
                    </td>
                    <td className="px-6 py-7">
                      <span className={`px-4 py-2 rounded-xl text-[10px] font-black uppercase border transition-all inline-flex items-center gap-2 ${getStatusColor(status)}`}>
                        {status === 'Processing' && <div className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse"></div>}
                        {status}
                      </span>
                    </td>
                    <td className="px-6 py-7">
                       <span className={`px-3 py-1.5 rounded-xl text-[9px] font-black uppercase border transition-all inline-flex items-center gap-2 ${
                        t.paymentStatus === 'PAID' ? 'bg-emerald-50 text-emerald-600 border-emerald-100 dark:bg-emerald-900/10 dark:text-emerald-400' :
                        t.paymentStatus === 'HALF_PAID' ? 'bg-amber-50 text-amber-600 border-amber-100' :
                        'bg-rose-50 text-rose-600 border-rose-100'
                      }`}>
                        {t.paymentStatus === 'PAID' ? 'Cleared' : t.paymentStatus === 'HALF_PAID' ? 'Partial' : 'Pending'}
                      </span>
                    </td>
                    <td className="px-6 py-7 font-black text-darkpink text-lg">₱{t.price.toLocaleString()}</td>
                    {isAdmin && (
                      <td className="px-8 py-7 text-right">
                        <div className="flex items-center justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                          <button onClick={() => navigate(`/edit-transaction/${t.id}`)} className="w-10 h-10 rounded-xl bg-slate-50 dark:bg-slate-800 text-slate-500 hover:text-darkpink flex items-center justify-center transition-all"><i className="fas fa-edit"></i></button>
                          <button onClick={() => setDeleteConfirm({ isOpen: true, id: t.id, name: t.clientName })} className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-500 hover:text-red-500 flex items-center justify-center transition-all"><i className="fas fa-trash-can"></i></button>
                        </div>
                      </td>
                    )}
                  </tr>
                );
              })}
              {transactions.length === 0 && (
                <tr>
                  <td colSpan={isAdmin ? 6 : 5} className="px-8 py-32 text-center text-slate-400 font-bold uppercase tracking-widest text-xs opacity-20">
                    No ML matching records located.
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

export default MLList;