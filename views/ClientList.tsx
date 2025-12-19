
import React, { useState } from 'react';
import { AppState, ClientStatus, RobloxStatus, TransactionType, Transaction, ActivityLog } from '../types';
import { getRobloxStatus, getMLStatus } from '../store';

interface Props {
  state: AppState;
  updateState: (updater: (prev: AppState) => AppState) => void;
}

interface ConfirmState {
  isOpen: boolean;
  type: 'block' | 'unblock' | 'delete' | null;
  clientId: string | null;
  clientName: string | null;
}

type FilterType = 'APPROVED' | 'BLOCKED';

const ClientList: React.FC<Props> = ({ state, updateState }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [activeFilter, setActiveFilter] = useState<FilterType>('APPROVED');
  const [notification, setNotification] = useState<string | null>(null);
  const [confirm, setConfirm] = useState<ConfirmState>({
    isOpen: false,
    type: null,
    clientId: null,
    clientName: null
  });

  const clientsArr = Array.isArray(state.clients) ? state.clients : [];
  
  const approvedCount = clientsArr.filter(c => c.status === ClientStatus.APPROVED).length;
  const blockedCount = clientsArr.filter(c => c.status === ClientStatus.BLOCKED).length;

  const displayClients = clientsArr
    .filter(c => {
      if (activeFilter === 'APPROVED') return c.status === ClientStatus.APPROVED;
      if (activeFilter === 'BLOCKED') return c.status === ClientStatus.BLOCKED;
      return false;
    })
    .filter(c => c.facebookName.toLowerCase().includes(searchTerm.toLowerCase()));

  const showNotification = (msg: string) => {
    setNotification(msg);
    setTimeout(() => setNotification(null), 3000);
  };

  const openConfirm = (type: 'block' | 'unblock' | 'delete', id: string, name: string) => {
    setConfirm({ isOpen: true, type, clientId: id, clientName: name });
  };

  const closeConfirm = () => {
    setConfirm({ isOpen: false, type: null, clientId: null, clientName: null });
  };

  const executeAction = () => {
    const { type, clientId, clientName } = confirm;
    if (!clientId || !type) return;

    updateState(prev => {
      const currentClients = Array.isArray(prev.clients) ? prev.clients : [];
      const currentTrans = Array.isArray(prev.transactions) ? prev.transactions : [];
      const currentLogs = Array.isArray(prev.activityLogs) ? prev.activityLogs : [];

      const newLog: ActivityLog = {
        id: Math.random().toString(36).substr(2, 9),
        action: type === 'block' ? 'BLOCK' : type === 'unblock' ? 'UNBLOCK' : 'DELETE_CLIENT',
        targetName: clientName || 'Unknown Client',
        details: type === 'block' 
          ? `Restricted access for ${clientName}` 
          : type === 'unblock' 
            ? `Restored access and cancelled active orders for ${clientName}`
            : `Deleted client ${clientName} and cancelled active orders`,
        timestamp: Date.now(),
        adminName: prev.systemSettings.adminUsername || 'Admin'
      };

      if (type === 'delete' || type === 'unblock') {
        const updatedTransactions: Transaction[] = currentTrans.map((t: Transaction): Transaction => {
          if (t.clientId === clientId) {
            const status = t.type === TransactionType.ROBLOX 
              ? getRobloxStatus(t, prev.clients) 
              : getMLStatus(t);
            
            if (status !== 'Done' && status !== 'Expired' && !t.isCancelled) {
              return { 
                ...t, 
                isCancelled: true, 
                statusOverride: t.type === TransactionType.ROBLOX ? RobloxStatus.CANCELLED : 'Cancelled' 
              } as Transaction;
            }
          }
          return t;
        });

        return {
          ...prev,
          clients: currentClients.filter(c => c.id !== clientId),
          transactions: updatedTransactions,
          activityLogs: [newLog, ...currentLogs]
        };
      } else {
        return {
          ...prev,
          clients: currentClients.map(c => c.id === clientId ? { ...c, status: ClientStatus.BLOCKED } : c),
          activityLogs: [newLog, ...currentLogs]
        };
      }
    });

    const actionText = type === 'block' ? 'blocked' : type === 'unblock' ? 'removed/unblocked' : 'deleted';
    showNotification(`${clientName} ${actionText}. History preserved, active orders cancelled.`);
    closeConfirm();
  };

  return (
    <div className="space-y-8 relative animate-in fade-in duration-500">
      {notification && (
        <div className="fixed top-24 right-8 z-[60] animate-in fade-in slide-in-from-right-4 duration-300">
          <div className="bg-slate-900 dark:bg-slate-800 text-white px-6 py-4 rounded-2xl shadow-2xl flex items-center gap-3 border border-slate-700">
            <i className="fas fa-circle-check text-emerald-400"></i>
            <span className="text-sm font-black uppercase tracking-tight">{notification}</span>
          </div>
        </div>
      )}

      {confirm.isOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 animate-in fade-in duration-200">
          <div className="absolute inset-0 bg-slate-950/60 backdrop-blur-sm" onClick={closeConfirm}></div>
          <div className="relative w-full max-w-md bg-white dark:bg-slate-900 rounded-[2.5rem] shadow-2xl border border-slate-100 dark:border-slate-800 p-10 overflow-hidden transform animate-in zoom-in-95 duration-300">
            <div className={`absolute top-0 left-0 w-full h-2 ${
              confirm.type === 'delete' ? 'bg-red-500' : 
              confirm.type === 'block' ? 'bg-amber-500' : 'bg-emerald-500'
            }`}></div>
            
            <div className="mb-8 text-center">
              <div className={`w-16 h-16 rounded-2xl mx-auto mb-6 flex items-center justify-center text-2xl ${
                confirm.type === 'delete' ? 'bg-red-50 text-red-500' : 
                confirm.type === 'block' ? 'bg-amber-50 text-amber-500' : 'bg-emerald-50 text-emerald-500'
              }`}>
                <i className={`fas ${confirm.type === 'delete' ? 'fa-trash-can' : confirm.type === 'block' ? 'fa-user-slash' : 'fa-user-plus'}`}></i>
              </div>
              <h3 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight mb-2">
                {confirm.type === 'delete' ? 'Remove Client?' : 
                 confirm.type === 'block' ? 'Block Client?' : 'Unblock Client?'}
              </h3>
              <p className="text-slate-500 font-medium text-sm leading-relaxed">
                {confirm.type === 'delete' ? `Removing ${confirm.clientName} will cancel their active orders but keep their "Done" transaction history. The client can re-apply later.` : 
                 confirm.type === 'block' ? `Blocking ${confirm.clientName} will prevent them from logging in. Their current orders stay as-is.` : 
                 `Unblocking ${confirm.clientName} will allow them to re-request access. Any non-completed orders will be automatically cancelled.`}
              </p>
            </div>

            <div className="flex gap-4">
              <button 
                type="button"
                onClick={closeConfirm}
                className="flex-1 py-4 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 rounded-2xl font-black text-[10px] uppercase tracking-widest hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
              >
                Cancel
              </button>
              <button 
                type="button"
                onClick={executeAction}
                className={`flex-1 py-4 text-white rounded-2xl font-black text-[10px] uppercase tracking-widest shadow-lg transition-all transform active:scale-95 ${
                  confirm.type === 'delete' ? 'bg-red-600 hover:bg-red-700 shadow-red-200' : 
                  confirm.type === 'block' ? 'bg-amber-600 hover:bg-amber-700 shadow-amber-200' : 
                  'bg-emerald-600 hover:bg-emerald-700 shadow-emerald-200'
                }`}
              >
                Confirm
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="flex flex-col xl:flex-row xl:items-end justify-between gap-8">
        <div>
          <h1 className="text-4xl font-black text-slate-900 dark:text-white tracking-tight">Client Directory</h1>
          <p className="text-slate-500 font-medium text-sm mt-1 mb-8">All customers are stored here. Removing/Unblocking a client cancels pending orders but keeps completed records.</p>
          
          <div className="inline-flex p-1.5 bg-slate-100 dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700">
            <button 
              type="button"
              onClick={() => setActiveFilter('APPROVED')}
              className={`px-8 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all flex items-center gap-2 ${activeFilter === 'APPROVED' ? 'bg-white dark:bg-slate-700 text-emerald-600 shadow-sm' : 'text-slate-400 hover:text-slate-600'}`}
            >
              <div className={`w-1.5 h-1.5 rounded-full ${activeFilter === 'APPROVED' ? 'bg-emerald-500' : 'bg-slate-400'}`}></div>
              Active ({approvedCount})
            </button>
            <button 
              type="button"
              onClick={() => setActiveFilter('BLOCKED')}
              className={`px-8 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all flex items-center gap-2 ${activeFilter === 'BLOCKED' ? 'bg-white dark:bg-slate-700 text-red-500 shadow-sm' : 'text-slate-400 hover:text-slate-600'}`}
            >
              <div className={`w-1.5 h-1.5 rounded-full ${activeFilter === 'BLOCKED' ? 'bg-red-500' : 'bg-slate-400'}`}></div>
              Blocked ({blockedCount})
            </button>
          </div>
        </div>
        
        <div className="relative w-full sm:w-80 group">
          <i className="fas fa-search absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-darkpink transition-colors"></i>
          <input 
            type="text"
            placeholder="Search by name..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-12 pr-4 py-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl outline-none focus:border-darkpink transition-all font-bold text-sm shadow-sm"
          />
        </div>
      </div>

      <div className="bg-white dark:bg-slate-900 rounded-[2.5rem] border border-slate-100 dark:border-slate-800 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead className="bg-slate-50/50 dark:bg-slate-800/50 border-b border-slate-100 dark:border-slate-800">
              <tr className="text-[10px] font-black text-slate-400 uppercase tracking-widest">
                <th className="px-8 py-6">Customer Identity</th>
                <th className="px-6 py-6">Status</th>
                <th className="px-8 py-6 text-right">System Management</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50 dark:divide-slate-800">
              {displayClients.map(c => (
                <tr key={c.id} className="group hover:bg-slate-50/50 dark:hover:bg-slate-800/50 transition-all duration-300">
                  <td className="px-8 py-7">
                    <div className="flex items-center gap-4">
                      <div className={`w-14 h-14 rounded-2xl flex items-center justify-center font-black text-xl border transition-colors ${
                        c.status === ClientStatus.APPROVED 
                        ? 'bg-pink-50 text-darkpink border-pink-100' 
                        : 'bg-red-50 text-red-500 border-red-100'
                      }`}>
                        {c.facebookName.charAt(0)}
                      </div>
                      <div>
                        <p className="font-black text-slate-900 dark:text-slate-200 text-lg leading-tight">{c.facebookName}</p>
                        <p className="text-[10px] font-bold text-slate-400 font-mono tracking-tighter mt-1">ID: {c.id}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-7">
                    <span className={`px-4 py-2 rounded-xl text-[10px] font-black uppercase border transition-all inline-flex items-center gap-2 ${
                      c.status === ClientStatus.APPROVED 
                      ? 'bg-emerald-50 text-emerald-600 border-emerald-100 shadow-sm shadow-emerald-100/50' 
                      : 'bg-red-50 text-red-500 border-red-100 shadow-sm shadow-red-100/50'
                    }`}>
                      <div className={`w-1.5 h-1.5 rounded-full ${c.status === ClientStatus.APPROVED ? 'bg-emerald-500' : 'bg-red-500'}`}></div>
                      {c.status === ClientStatus.APPROVED ? 'Verified' : 'Blocked'}
                    </span>
                  </td>
                  <td className="px-8 py-7">
                    <div className="flex items-center justify-end gap-3">
                      {c.status === ClientStatus.APPROVED ? (
                        <button 
                          type="button"
                          onClick={() => openConfirm('block', c.id, c.facebookName)}
                          className="flex items-center gap-2 px-6 py-3 bg-amber-50 hover:bg-amber-500 hover:text-white dark:bg-amber-900/10 dark:text-amber-500 dark:hover:bg-amber-500 dark:hover:text-white rounded-xl text-[10px] font-black uppercase tracking-widest transition-all border border-amber-100 dark:border-amber-800/50"
                        >
                          <i className="fas fa-user-slash"></i>
                          Block Access
                        </button>
                      ) : (
                        <button 
                          type="button"
                          onClick={() => openConfirm('unblock', c.id, c.facebookName)}
                          className="flex items-center gap-2 px-6 py-3 bg-emerald-50 hover:bg-emerald-500 hover:text-white dark:bg-emerald-900/10 dark:text-emerald-500 dark:hover:bg-emerald-500 dark:hover:text-white rounded-xl text-[10px] font-black uppercase tracking-widest transition-all border border-emerald-100 dark:border-emerald-800/50"
                        >
                          <i className="fas fa-user-plus"></i>
                          Unblock
                        </button>
                      )}
                      
                      <button 
                        type="button"
                        onClick={() => openConfirm('delete', c.id, c.facebookName)}
                        className="flex items-center gap-2 px-6 py-3 bg-red-50 hover:bg-red-500 hover:text-white dark:bg-red-900/10 dark:text-red-500 dark:hover:bg-red-500 dark:hover:text-white rounded-xl text-[10px] font-black uppercase tracking-widest transition-all border border-red-100 dark:border-red-800/50"
                      >
                        <i className="fas fa-trash-can"></i>
                        Remove Client
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {displayClients.length === 0 && (
                <tr>
                  <td colSpan={3} className="px-8 py-32 text-center">
                    <div className="opacity-10 flex flex-col items-center gap-5 grayscale scale-90">
                      <i className="fas fa-users-slash text-9xl text-slate-400"></i>
                      <p className="font-black uppercase tracking-[0.2em] text-sm text-slate-400">
                        {activeFilter === 'BLOCKED' ? 'No blocked customers found.' : 'No active customers found.'}
                      </p>
                    </div>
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

export default ClientList;
