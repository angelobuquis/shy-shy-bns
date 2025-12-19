
import React, { useState } from 'react';
import { AppState, ClientStatus, Client } from '../types';

interface Props {
  state: AppState;
  updateState: (updater: (prev: AppState) => AppState) => void;
}

interface ConfirmState {
  isOpen: boolean;
  client: Client | null;
  action: ClientStatus | null;
}

const PendingRequests: React.FC<Props> = ({ state, updateState }) => {
  const pending = state.clients.filter(c => c.status === ClientStatus.PENDING);
  const [confirm, setConfirm] = useState<ConfirmState>({
    isOpen: false,
    client: null,
    action: null
  });

  const openConfirm = (client: Client, action: ClientStatus) => {
    setConfirm({ isOpen: true, client, action });
  };

  const closeConfirm = () => {
    setConfirm({ isOpen: false, client: null, action: null });
  };

  const executeAction = () => {
    if (!confirm.client || !confirm.action) return;

    const { id } = confirm.client;
    const newStatus = confirm.action;

    updateState(prev => ({
      ...prev,
      clients: prev.clients.map(c => c.id === id ? { ...c, status: newStatus } : c)
    }));

    closeConfirm();
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div>
        <h1 className="text-4xl font-black text-slate-900 dark:text-white tracking-tight">Access Requests</h1>
        <p className="text-slate-500 font-medium text-sm mt-1">New customers waiting for your approval to view the shop.</p>
      </div>

      {/* Confirmation Modal */}
      {confirm.isOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 animate-in fade-in duration-200">
          <div className="absolute inset-0 bg-slate-950/60 backdrop-blur-sm" onClick={closeConfirm}></div>
          <div className="relative w-full max-w-md bg-white dark:bg-slate-900 rounded-[2.5rem] shadow-2xl border border-slate-100 dark:border-slate-800 p-10 overflow-hidden transform animate-in zoom-in-95 duration-300">
            <div className={`absolute top-0 left-0 w-full h-2 ${confirm.action === ClientStatus.APPROVED ? 'bg-emerald-500' : 'bg-red-500'}`}></div>
            
            <div className="mb-8 text-center">
              <div className={`w-16 h-16 rounded-2xl mx-auto mb-6 flex items-center justify-center text-2xl ${confirm.action === ClientStatus.APPROVED ? 'bg-emerald-50 dark:bg-emerald-900/20 text-emerald-500' : 'bg-red-50 dark:bg-red-900/20 text-red-500'} border border-slate-100 dark:border-slate-800/50`}>
                <i className={`fas ${confirm.action === ClientStatus.APPROVED ? 'fa-user-check' : 'fa-user-xmark'}`}></i>
              </div>
              <h3 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight mb-2 uppercase">
                {confirm.action === ClientStatus.APPROVED ? 'Approve Access?' : 'Decline Request?'}
              </h3>
              <p className="text-slate-500 dark:text-slate-400 font-medium text-sm leading-relaxed">
                {confirm.action === ClientStatus.APPROVED 
                  ? `Allowing access will let ${confirm.client?.facebookName} view the shop queue and place orders.` 
                  : `Declining will prevent ${confirm.client?.facebookName} from entering the shop. They will see a decline message upon login.`}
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
                  confirm.action === ClientStatus.APPROVED 
                    ? 'bg-emerald-600 hover:bg-emerald-700 shadow-emerald-200' 
                    : 'bg-red-600 hover:bg-red-700 shadow-red-200'
                }`}
              >
                {confirm.action === ClientStatus.APPROVED ? 'Confirm Approval' : 'Confirm Decline'}
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="bg-white dark:bg-slate-900 rounded-[2.5rem] border border-slate-100 dark:border-slate-800 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead className="bg-slate-50/50 dark:bg-slate-800/50 border-b border-slate-100 dark:border-slate-800">
              <tr className="text-[10px] font-black text-slate-400 uppercase tracking-widest">
                <th className="px-8 py-6">Requested By</th>
                <th className="px-6 py-6">Request Date</th>
                <th className="px-8 py-6 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50 dark:divide-slate-800">
              {pending.map(c => (
                <tr key={c.id} className="group hover:bg-slate-50/50 dark:hover:bg-slate-800/50 transition-all duration-300">
                  <td className="px-8 py-7">
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 rounded-2xl bg-orange-50 dark:bg-orange-900/10 text-orange-600 flex items-center justify-center font-black text-lg border border-orange-100 dark:border-orange-800">
                        {c.facebookName.charAt(0)}
                      </div>
                      <div>
                        <p className="font-black text-slate-900 dark:text-slate-200 text-base">{c.facebookName}</p>
                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">New Customer Request</span>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-7 font-black text-sm text-slate-500">
                    {new Date(c.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                  </td>
                  <td className="px-8 py-7">
                    <div className="flex items-center justify-end gap-3">
                      <button 
                        onClick={() => openConfirm(c, ClientStatus.APPROVED)}
                        className="flex items-center gap-2 px-6 py-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-[10px] font-black uppercase tracking-widest shadow-lg shadow-emerald-200 dark:shadow-none transition-all transform hover:-translate-y-0.5 active:translate-y-0"
                      >
                        <i className="fas fa-check"></i>
                        Approve Access
                      </button>
                      <button 
                        onClick={() => openConfirm(c, ClientStatus.DECLINED)}
                        className="px-6 py-3 bg-slate-100 dark:bg-slate-800 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-900/20 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all"
                      >
                        Decline
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {pending.length === 0 && (
                <tr>
                  <td colSpan={3} className="px-8 py-24 text-center">
                    <div className="opacity-20 flex flex-col items-center gap-3 grayscale">
                      <i className="fas fa-inbox text-5xl"></i>
                      <p className="font-black uppercase tracking-widest text-xs">No pending requests at the moment.</p>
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

export default PendingRequests;
