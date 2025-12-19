
import React from 'react';
import { AppState, TransactionType } from '../types';
import { getRobloxStatus, getMLStatus } from '../store';
import { translations } from '../translations';

interface Props {
  state: AppState;
}

const ClientDashboard: React.FC<Props> = ({ state }) => {
  const myName = state.currentUser?.facebookName;
  const lang = state.selectedLanguage;
  const t = translations[lang];

  const getStatusTranslation = (status: string) => {
    switch(status) {
      case 'Processing': return t.processing;
      case 'Done': return t.done;
      case 'Unpending': return t.unpending;
      case 'Delay': return t.delay;
      case 'Expired': return t.expired;
      case 'Cancelled': return t.cancelled;
      default: return status;
    }
  };

  const visibleTransactions = (state.transactions || [])
    .filter(tr => !tr.isCancelled)
    .sort((a, b) => b.createdAt - a.createdAt);

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6">
        <div>
          <h1 className="text-3xl font-black text-slate-900 dark:text-white tracking-tight">
            {t.welcome}, {myName}!
          </h1>
          <p className="text-slate-500 font-medium text-sm mt-1">
            {lang === 'EN' ? 'Viewing all current shop transactions and statuses.' : lang === 'TL' ? 'Tinitingnan ang lahat ng kasalukuyang transaksyon.' : 'Gatan-aw sa tanan nga mga transaksyon sa shop.'}
          </p>
        </div>
        <div className="flex items-center gap-3 px-6 py-3 bg-pink-50 dark:bg-pink-900/20 rounded-2xl border border-pink-100 dark:border-pink-800">
           <i className="fas fa-circle-check text-darkpink"></i>
           <span className="text-xs font-bold text-darkpink uppercase tracking-widest">{t.allTransactions}</span>
        </div>
      </div>

      <div className="bg-white dark:bg-slate-900 rounded-[2.5rem] shadow-lg border border-slate-100 dark:border-slate-800 overflow-hidden">
        <div className="p-8 bg-darkpink text-white font-black text-xl flex items-center gap-3">
          <i className="fas fa-receipt"></i>
          {t.shopHistory}
        </div>
        
        <div className="overflow-x-auto">
          <table className="w-full text-left min-w-[800px]">
            <thead className="bg-slate-50 dark:bg-slate-800 border-b border-slate-100 dark:border-slate-700">
              <tr className="text-[10px] font-black text-slate-400 uppercase tracking-widest">
                <th className="px-8 py-5">{t.date}</th>
                <th className="px-6 py-5">{t.client}</th>
                <th className="px-6 py-5">{t.details}</th>
                <th className="px-6 py-5">{t.price}</th>
                <th className="px-8 py-5">{t.status}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50 dark:divide-slate-800">
              {visibleTransactions.map(tr => {
                const isRoblox = tr.type === TransactionType.ROBLOX;
                const status = isRoblox ? getRobloxStatus(tr, state.clients) : getMLStatus(tr);
                const isMine = tr.clientName === myName;
                
                return (
                  <tr key={tr.id} className={`group transition-colors ${isMine ? 'bg-pink-50/30 dark:bg-pink-900/5' : 'hover:bg-slate-50/50 dark:hover:bg-slate-800/50'}`}>
                    <td className="px-8 py-6 text-xs font-bold text-slate-400">
                      {new Date(tr.createdAt).toLocaleDateString()}
                    </td>
                    <td className="px-6 py-6 font-black text-slate-900 dark:text-slate-200">
                      <div className="flex items-center gap-2">
                        {tr.clientName}
                        {isMine && <span className="bg-darkpink text-white text-[8px] px-1.5 py-0.5 rounded uppercase tracking-widest font-black">{t.you}</span>}
                      </div>
                    </td>
                    <td className="px-6 py-6">
                      <div className="flex flex-col gap-1.5">
                        <span className={`w-fit px-2 py-0.5 rounded-md text-[9px] font-black uppercase ${isRoblox ? 'bg-blue-50 text-blue-600' : 'bg-purple-50 text-purple-600'}`}>
                          {isRoblox ? 'Roblox' : 'Mobile Legends'}
                        </span>
                        {isRoblox ? (
                          <p className="text-[11px] font-bold text-slate-500">
                            {tr.amount} Robux &bull; {tr.robloxUsername}
                          </p>
                        ) : (
                          <p className="text-[11px] font-bold text-slate-500">
                            {tr.ign} &bull; {tr.mlType}
                          </p>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-6 font-black text-darkpink">₱{tr.price.toLocaleString()}</td>
                    <td className="px-8 py-6">
                      <span className={`px-4 py-2 rounded-xl text-[10px] font-black uppercase border transition-all ${
                        status === 'Done' ? 'bg-emerald-50 text-emerald-600 border-emerald-100' :
                        status === 'Expired' ? 'bg-slate-50 text-slate-500 border-slate-100' :
                        status === 'Pending' || status === 'Processing' ? 'bg-amber-50 text-amber-600 border-amber-100' :
                        'bg-indigo-50 text-indigo-600 border-indigo-100'
                      }`}>
                        {getStatusTranslation(status)}
                      </span>
                    </td>
                  </tr>
                );
              })}
              {visibleTransactions.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-8 py-20 text-center">
                    <div className="flex flex-col items-center gap-3 grayscale opacity-30">
                      <i className="fas fa-ghost text-4xl mb-2"></i>
                      <p className="font-bold uppercase tracking-widest text-xs">{t.noTrans}</p>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-pink-100 dark:bg-pink-900/20 p-8 rounded-3xl border border-pink-200 dark:border-pink-800">
          <h3 className="font-black text-pink-900 dark:text-pink-100 mb-3 flex items-center gap-2">
            <i className="fab fa-roblox"></i>
            {t.robloxPolicy}
          </h3>
          <p className="text-xs text-pink-800 dark:text-pink-200 opacity-80 font-bold leading-relaxed">
            {lang === 'EN' 
              ? 'Automated processing: Fast (3 days), Slow (7 days), and Mins (24 hours). After unpending, there is a 5-day verification period before marked as "Done". Completed orders expire 24 hours after completion.'
              : lang === 'TL' 
                ? 'Automated na proseso: Mabilis (3 araw), Mabagal (7 araw), at Mins (24 oras). Pagkatapos ng unpending, mayroong 5 araw na verification bago markahang "Done". Ang mga tapos na order ay mawawala pagkalipas ng 24 oras.'
                : 'Automated processing: Paspas (3 ka adlaw), Hinay (7 ka adlaw), ug Mins (24 ka oras). Pagkahuman og unpending, naay 5 ka adlaw nga verification bago ma-markahan og "Nahuman". Mawala ang order 24 ka oras human ma-kompleto.'}
          </p>
        </div>
        <div className="bg-purple-100 dark:bg-purple-900/20 p-8 rounded-3xl border border-purple-200 dark:border-purple-800">
          <h3 className="font-black text-purple-900 dark:text-purple-100 mb-3 flex items-center gap-2">
            <i className="fas fa-bolt"></i>
            {t.mlPolicy}
          </h3>
          <p className="text-xs text-purple-800 dark:text-purple-200 opacity-80 font-bold leading-relaxed">
            {lang === 'EN'
              ? 'All ML orders are processed for 8 days. Once the 8-day processing period is reached, the status becomes "Done". Transactions and account access will be removed 24 hours after the status turns "Done".'
              : lang === 'TL'
                ? 'Ang lahat ng ML order ay pinoproseso sa loob ng 8 araw. Kapag narating na ang 8-araw na processing period, ang status ay magiging "Done". Ang mga transaksyon ay tatanggalin 24 oras matapos maging "Done".'
                : 'Tanan nga ML orders kay iproseso sulod sa 8 ka adlaw. Inig abot na og 8 ka adlaw, ang status mahimong "Nahuman". Ang mga transaksyon kay tangtangon 24 ka oras human mahuman.'}
          </p>
        </div>
      </div>
    </div>
  );
};

export default ClientDashboard;
