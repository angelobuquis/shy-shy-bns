
import React from 'react';
import { useNavigate } from 'react-router-dom';
import { AppState, TransactionType, ClientStatus, PaymentStatus, MLTransaction } from '../types';

interface Props { 
  state: AppState;
  updateState: (updater: (prev: AppState) => AppState) => void;
}

const StatCard = ({ label, value, icon, color, trend, isCurrency }: { label: string; value: number | string; icon: string; color: string; trend: string; isCurrency?: boolean }) => (
  <div className="group relative bg-white dark:bg-slate-900 p-8 rounded-[2.5rem] border border-slate-100 dark:border-slate-800 shadow-sm hover:shadow-2xl transition-all duration-500 overflow-hidden">
    <div className={`absolute -right-4 -top-4 w-32 h-32 rounded-full opacity-[0.03] ${color} blur-2xl group-hover:opacity-[0.08] transition-opacity`}></div>
    <div className="flex items-start justify-between relative z-10">
      <div className="space-y-3">
        <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">{label}</p>
        <p className="text-4xl font-black tracking-tight text-slate-900 dark:text-white">
          {isCurrency ? `₱${Number(value).toLocaleString()}` : Number(value).toLocaleString()}
        </p>
        <div className="flex items-center gap-2">
           <span className={`text-[10px] font-black px-2 py-0.5 rounded-lg ${trend.includes('+') ? 'bg-emerald-50 text-emerald-600' : 'bg-slate-50 text-slate-500'} dark:bg-slate-800`}>{trend}</span>
        </div>
      </div>
      <div className={`w-14 h-14 rounded-3xl ${color} text-white flex items-center justify-center shadow-2xl group-hover:scale-110 group-hover:rotate-6 transition-all duration-500`}>
        <i className={`fas ${icon} text-2xl`}></i>
      </div>
    </div>
  </div>
);

const AdminDashboard: React.FC<Props> = ({ state, updateState }) => {
  const navigate = useNavigate();
  const activeCount = state.clients.filter(c => c.status === ClientStatus.APPROVED).length;
  const pendingCount = state.clients.filter(c => c.status === ClientStatus.PENDING).length;
  const transactions = Array.isArray(state.transactions) ? state.transactions : [];
  const robloxOrders = transactions.filter(t => t.type === TransactionType.ROBLOX && !t.isCancelled);
  const mlOrders = transactions.filter((t): t is MLTransaction => t.type === TransactionType.ML && !t.isCancelled);

  const totalRevenue = transactions
    .filter(t => !t.isCancelled)
    .reduce((sum, t) => sum + (t.price || 0), 0);

  const unpaidML = mlOrders
    .filter(t => t.paymentStatus !== PaymentStatus.PAID)
    .reduce((sum, t) => sum + (t.price || 0), 0);

  const handleQuickApprove = (id: string) => {
    updateState(prev => ({
      ...prev,
      clients: prev.clients.map(c => c.id === id ? { ...c, status: ClientStatus.APPROVED } : c)
    }));
  };

  return (
    <div className="space-y-10 animate-in fade-in duration-700">
      <header className="flex flex-col md:flex-row md:items-center justify-between gap-8">
        <div>
          <h1 className="text-5xl font-black text-slate-900 dark:text-white tracking-tighter uppercase leading-none mb-2">Operations Center</h1>
          <p className="text-slate-400 font-bold text-xs uppercase tracking-widest">Real-time analytical data and system health.</p>
        </div>
        <div className="flex items-center gap-4">
           <div className="hidden lg:flex flex-col items-end">
             <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Database Sync</span>
             <span className="text-[9px] font-black text-emerald-500 uppercase">Latency: 24ms</span>
           </div>
           <button onClick={() => navigate('/add-transaction')} className="bg-custom-primary text-white px-8 py-5 rounded-[2rem] font-black text-xs uppercase tracking-widest shadow-2xl shadow-custom-primary/30 hover:scale-105 active:scale-95 transition-all">
             Add Transaction
           </button>
        </div>
      </header>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-8">
        <StatCard label="Net Capital" value={totalRevenue} icon="fa-vault" color="bg-indigo-600" trend="+12% Month" isCurrency />
        <StatCard label="Receivables" value={unpaidML} icon="fa-money-bill-transfer" color="bg-amber-500" trend="Action Required" isCurrency />
        <StatCard label="Roblox Queue" value={robloxOrders.length} icon="fa-cubes" color="bg-blue-600" trend="Active Fulfillment" />
        <StatCard label="Client Base" value={activeCount} icon="fa-users-gear" color="bg-darkpink" trend="Growth Steady" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
        <div className="lg:col-span-8 bg-white dark:bg-slate-900 rounded-[3rem] border border-slate-100 dark:border-slate-800 shadow-sm overflow-hidden flex flex-col">
          <div className="p-10 border-b border-slate-50 dark:border-slate-800 flex items-center justify-between">
            <div className="flex items-center gap-4">
               <div className="w-2 h-10 bg-custom-primary rounded-full"></div>
               <div>
                 <h2 className="text-2xl font-black text-slate-900 dark:text-white uppercase tracking-tight">Activity Ledger</h2>
                 <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Tracking the latest 10 shop events</p>
               </div>
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] bg-slate-50/50 dark:bg-slate-800/50">
                <tr>
                  <th className="px-10 py-6">Customer</th>
                  <th className="px-6 py-6">Module</th>
                  <th className="px-6 py-6">Status</th>
                  <th className="px-10 py-6 text-right">Value</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50 dark:divide-slate-800">
                {transactions.slice(-10).reverse().map(t => (
                  <tr key={t.id} className="group hover:bg-slate-50 dark:hover:bg-slate-800 transition-all duration-300">
                    <td className="px-10 py-6">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-lg bg-slate-100 dark:bg-slate-700 flex items-center justify-center font-black text-xs text-custom-primary">{t.clientName.charAt(0)}</div>
                        <span className="font-black text-slate-900 dark:text-slate-100 uppercase text-xs">{t.clientName}</span>
                      </div>
                    </td>
                    <td className="px-6 py-6">
                      <span className={`px-3 py-1.5 rounded-xl text-[9px] font-black uppercase tracking-widest ${t.type === 'ROBLOX' ? 'bg-blue-50 text-blue-600 border border-blue-100' : 'bg-purple-50 text-purple-600 border border-purple-100'} dark:bg-slate-800`}>
                        {t.type === 'ROBLOX' ? 'RBX' : 'MLBB'}
                      </span>
                    </td>
                    <td className="px-6 py-6">
                       <div className="flex items-center gap-2">
                          <div className={`w-1.5 h-1.5 rounded-full ${t.isCancelled ? 'bg-slate-300' : 'bg-emerald-500 animate-pulse'}`}></div>
                          <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest">
                            {t.isCancelled ? 'Halted' : 'Active'}
                          </span>
                       </div>
                    </td>
                    <td className="px-10 py-6 text-right font-black text-custom-primary text-sm">₱{t.price.toLocaleString()}</td>
                  </tr>
                ))}
                {transactions.length === 0 && (
                  <tr>
                    <td colSpan={4} className="py-24 text-center">
                       <i className="fas fa-inbox text-5xl text-slate-100 mb-4 block"></i>
                       <p className="text-slate-400 text-xs font-black uppercase tracking-widest">Empty Ledger</p>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="lg:col-span-4 flex flex-col gap-8">
           <div className="bg-slate-900 dark:bg-slate-800 rounded-[3rem] p-10 text-white shadow-2xl relative overflow-hidden group">
              <div className="absolute -right-10 -bottom-10 w-48 h-48 bg-white/5 rounded-full group-hover:scale-125 transition-transform duration-1000"></div>
              <h3 className="text-xl font-black uppercase tracking-tight mb-4 flex items-center gap-3">
                <i className="fas fa-radar text-custom-primary"></i>
                Request Radar
              </h3>
              <p className="text-xs text-slate-400 font-bold uppercase tracking-widest mb-8">Pending approval queue</p>
              
              <div className="space-y-4 max-h-[300px] overflow-y-auto pr-2 custom-scrollbar">
                {state.clients.filter(c => c.status === ClientStatus.PENDING).map(c => (
                  <div key={c.id} className="flex items-center justify-between p-4 bg-white/5 rounded-2xl hover:bg-white/10 transition-all border border-white/5">
                    <div className="min-w-0">
                      <p className="font-black text-xs uppercase truncate">{c.facebookName}</p>
                      <p className="text-[8px] font-bold text-slate-500 uppercase tracking-widest mt-0.5">Awaiting Sync</p>
                    </div>
                    <button onClick={() => handleQuickApprove(c.id)} className="w-10 h-10 rounded-xl bg-custom-primary flex items-center justify-center hover:scale-110 active:scale-95 transition-all shadow-lg shadow-custom-primary/20">
                      <i className="fas fa-check text-xs"></i>
                    </button>
                  </div>
                ))}
                {pendingCount === 0 && (
                  <div className="text-center py-10 opacity-30">
                    <p className="text-[10px] font-black uppercase tracking-widest">No New Signals</p>
                  </div>
                )}
              </div>
           </div>

           <div className="bg-white dark:bg-slate-900 rounded-[3rem] p-10 border border-slate-100 dark:border-slate-800 shadow-sm">
              <h3 className="text-lg font-black uppercase tracking-tight mb-6 text-slate-900 dark:text-white">Shop Health</h3>
              <div className="space-y-6">
                 <div>
                    <div className="flex justify-between text-[10px] font-black uppercase tracking-widest text-slate-400 mb-2">
                       <span>Fulfilled Ratio</span>
                       <span>84%</span>
                    </div>
                    <div className="h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                       <div className="h-full bg-emerald-500 w-[84%]"></div>
                    </div>
                 </div>
                 <div>
                    <div className="flex justify-between text-[10px] font-black uppercase tracking-widest text-slate-400 mb-2">
                       <span>Database Usage</span>
                       <span>12%</span>
                    </div>
                    <div className="h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                       <div className="h-full bg-indigo-500 w-[12%]"></div>
                    </div>
                 </div>
              </div>
           </div>
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;
