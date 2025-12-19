
import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { 
  AppState, TransactionType, RobloxProcessingSpeed, 
  MLType, PaymentStatus, ClientStatus, Transaction, RobloxStatus, ActivityLog,
  RobloxTransaction, MLTransaction
} from '../types';

const commonInputStyles = "w-full px-5 py-4 bg-slate-50 dark:bg-slate-800 border-2 border-transparent focus:border-darkpink rounded-2xl outline-none font-bold text-sm text-slate-900 dark:text-slate-100 transition-all placeholder:text-slate-400";

const toTitleCase = (str: string) => {
  return str
    .trim()
    .toLowerCase()
    .split(/\s+/)
    .map(word => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
};

const FormSection = ({ title, icon, children }: { title: string; icon: string; children?: React.ReactNode }) => (
  <div className="space-y-6">
    <div className="flex items-center gap-3 border-b border-slate-100 dark:border-slate-800 pb-4">
      <div className="w-8 h-8 rounded-lg bg-pink-50 dark:bg-slate-800 text-darkpink flex items-center justify-center">
        <i className={`fas ${icon} text-sm`}></i>
      </div>
      <h3 className="text-sm font-black uppercase tracking-widest text-slate-800 dark:text-slate-200">{title}</h3>
    </div>
    <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-6">
      {children}
    </div>
  </div>
);

const InputWrapper = ({ label, children }: { label: string; children?: React.ReactNode }) => (
  <div className="space-y-1.5">
    <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1">{label}</label>
    {children}
  </div>
);

interface Props {
  state: AppState;
  updateState: (updater: (prev: AppState) => AppState) => void;
  isEdit?: boolean;
}

const TransactionForm: React.FC<Props> = ({ state, updateState, isEdit }) => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [transType, setTransType] = useState<TransactionType>(TransactionType.ROBLOX);
  
  const [clientId, setClientId] = useState('ADMIN');
  const [customClientName, setCustomClientName] = useState('');
  const [robloxUser, setRobloxUser] = useState('');
  const [robloxAmount, setRobloxAmount] = useState<number | ''>(0);
  const [payMethod, setPayMethod] = useState<'CT' | 'NCT'>('CT');
  const [speed, setSpeed] = useState<RobloxProcessingSpeed>(RobloxProcessingSpeed.FAST);
  const [statusOverride, setStatusOverride] = useState<string>('');
  
  const [mlId, setMlId] = useState('');
  const [mlIgn, setMlIgn] = useState('');
  const [mlServer, setMlServer] = useState('');
  const [mlOrderType, setMlOrderType] = useState<MLType>(MLType.SKIN);
  const [mlPayStatus, setMlPayStatus] = useState<PaymentStatus>(PaymentStatus.PAID);
  const [price, setPrice] = useState<number | ''>(0);
  const [isCancelled, setIsCancelled] = useState(false);

  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Sync state when editing a specific transaction
  useEffect(() => {
    if (isEdit && id) {
      const trans = state.transactions.find(t => t.id === id);
      if (trans) {
        setTransType(trans.type);
        setClientId(trans.clientId || 'ADMIN');
        setPrice(trans.price);
        setIsCancelled(trans.isCancelled || false);
        setStatusOverride(trans.statusOverride || '');
        if (trans.type === TransactionType.ROBLOX) {
          const rt = trans as RobloxTransaction;
          setRobloxUser(rt.robloxUsername);
          setRobloxAmount(rt.amount);
          setPayMethod(rt.paymentMethod);
          setSpeed(rt.speed);
        } else {
          const mt = trans as MLTransaction;
          setMlId(mt.mlId);
          setMlIgn(mt.ign);
          setMlServer(mt.serverId);
          setMlOrderType(mt.mlType);
          setMlPayStatus(mt.paymentStatus);
        }
      }
    } else {
      // Reset if not editing
      setRobloxUser('');
      setRobloxAmount(0);
      setMlId('');
      setMlIgn('');
      setPrice(0);
      setIsCancelled(false);
      setStatusOverride('');
    }
  }, [isEdit, id, state.transactions]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setShowConfirmModal(true);
  };

  const commitTransaction = () => {
    setIsSubmitting(true);
    
    setTimeout(() => {
      let clientName = 'Admin';
      if (clientId !== 'ADMIN') {
        const c = state.clients.find(x => x.id === clientId);
        clientName = c ? c.facebookName : 'Deleted Client';
      } else if (customClientName) {
        clientName = toTitleCase(customClientName);
      }

      const finalPrice = price === '' ? 0 : price;
      let finalIsCancelled = isCancelled;
      if (statusOverride === RobloxStatus.CANCELLED || statusOverride === 'Cancelled') {
          finalIsCancelled = true;
      }

      const newTransBase = {
        id: isEdit && id ? id : Math.random().toString(36).substr(2, 9),
        clientId,
        clientName,
        price: finalPrice,
        isCancelled: finalIsCancelled,
        statusOverride: statusOverride !== '' ? statusOverride : undefined,
        createdAt: isEdit && id ? (state.transactions.find(t => t.id === id)?.createdAt || Date.now()) : Date.now()
      };

      let fullTrans: Transaction;
      if (transType === TransactionType.ROBLOX) {
        const finalAmount = robloxAmount === '' ? 0 : robloxAmount;
        fullTrans = { 
          ...newTransBase, 
          type: TransactionType.ROBLOX, 
          robloxUsername: robloxUser, 
          amount: finalAmount, 
          paymentMethod: payMethod, 
          speed: speed,
        } as RobloxTransaction;
      } else {
        fullTrans = { 
          ...newTransBase, 
          type: TransactionType.ML, 
          facebook: clientName,
          mlId, 
          ign: mlIgn, 
          serverId: mlServer, 
          mlType: mlOrderType, 
          paymentStatus: mlPayStatus 
        } as MLTransaction;
      }

      updateState(prev => {
        const currentTransactions = Array.isArray(prev.transactions) ? prev.transactions : [];
        const currentLogs = Array.isArray(prev.activityLogs) ? prev.activityLogs : [];
        
        const updatedState = {
          ...prev,
          transactions: isEdit 
            ? currentTransactions.map(t => t.id === id ? fullTrans : t)
            : [...currentTransactions, fullTrans]
        };

        const logAction = isEdit ? 'EDIT_TRANSACTION' : 'SETTINGS_UPDATE';
        const logDetails = isEdit 
          ? `Updated ${transType} record for ${clientName}. Total Price: ₱${finalPrice}` 
          : `Successfully added ${transType} transaction for ${clientName} at ₱${finalPrice}`;

        const actionLog: ActivityLog = {
          id: Math.random().toString(36).substr(2, 9),
          action: logAction as any,
          targetName: clientName,
          details: logDetails,
          timestamp: Date.now(),
          adminName: prev.systemSettings.adminUsername || 'Admin'
        };
        
        updatedState.activityLogs = [actionLog, ...currentLogs];
        return updatedState;
      });
      
      setIsSubmitting(false);
      navigate(transType === TransactionType.ROBLOX ? '/roblox' : '/ml');
    }, 700);
  };

  const activeClients = state.clients.filter(c => c.status === ClientStatus.APPROVED);

  return (
    <div className="max-w-4xl mx-auto pb-12 animate-in fade-in duration-500 relative">
      {showConfirmModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 animate-in fade-in duration-200">
          <div className="absolute inset-0 bg-slate-950/70 backdrop-blur-sm" onClick={() => !isSubmitting && setShowConfirmModal(false)}></div>
          <div className="relative w-full max-w-md bg-white dark:bg-slate-900 rounded-[2.5rem] shadow-2xl border border-slate-100 dark:border-slate-800 p-10 overflow-hidden transform animate-in zoom-in-95 duration-300">
            <div className={`absolute top-0 left-0 w-full h-2 ${isEdit ? 'bg-indigo-600' : 'bg-darkpink'}`}></div>
            
            <div className="mb-8 text-center">
              <div className={`w-16 h-16 rounded-2xl mx-auto mb-6 flex items-center justify-center text-2xl ${isEdit ? 'bg-indigo-50 dark:bg-indigo-900/20 text-indigo-600' : 'bg-pink-50 dark:bg-pink-900/20 text-darkpink'} border border-slate-100 dark:border-slate-800/50`}>
                {isSubmitting ? (
                  <i className="fas fa-spinner fa-spin"></i>
                ) : (
                  <i className={`fas ${isEdit ? 'fa-file-signature' : 'fa-cart-plus'}`}></i>
                )}
              </div>
              <h3 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight mb-2 uppercase">
                {isEdit ? 'Check Details?' : 'Successfully Add?'}
              </h3>
              <p className="text-slate-500 dark:text-slate-400 font-medium text-sm leading-relaxed">
                Review the transaction summary below before final commitment to the shop ledger.
              </p>
              
              <div className="mt-8 p-6 bg-slate-50 dark:bg-slate-800/80 rounded-[2rem] text-left border border-slate-100 dark:border-slate-700/50 space-y-4">
                <div className="flex justify-between items-center pb-3 border-b border-slate-200 dark:border-slate-700">
                  <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Target Client</span>
                  <span className="text-xs font-black text-slate-700 dark:text-slate-200">
                    {clientId === 'ADMIN' ? (customClientName || 'Guest Order') : (state.clients.find(c => c.id === clientId)?.facebookName || 'Client')}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-4 pt-1">
                  <div>
                    <span className="block text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">Category</span>
                    <span className="text-[10px] font-black uppercase text-darkpink px-2.5 py-1 bg-pink-50 dark:bg-pink-900/20 rounded-lg inline-block">
                      {transType === TransactionType.ROBLOX ? 'Roblox' : `ML ${mlOrderType}`}
                    </span>
                  </div>
                  <div>
                    <span className="block text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">
                      {transType === TransactionType.ROBLOX ? 'Amount' : 'IGN'}
                    </span>
                    <span className="text-[10px] font-black text-slate-700 dark:text-slate-200 truncate block">
                      {transType === TransactionType.ROBLOX ? `${robloxAmount} Robux` : mlIgn}
                    </span>
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-200 dark:border-slate-700 flex justify-between items-center">
                  <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Total Bill</span>
                  <span className="text-2xl font-black text-darkpink">₱{price || 0}</span>
                </div>
              </div>
            </div>

            <div className="flex gap-4">
              {!isSubmitting && (
                <button 
                  onClick={() => setShowConfirmModal(false)} 
                  className="flex-1 py-4 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 rounded-2xl font-black text-[10px] uppercase tracking-widest hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
                >
                  Go Back
                </button>
              )}
              <button 
                onClick={commitTransaction} 
                disabled={isSubmitting}
                className={`flex-1 py-4 text-white rounded-2xl font-black text-[10px] uppercase tracking-widest shadow-lg transition-all transform active:scale-95 ${
                  isSubmitting 
                    ? 'bg-slate-400 cursor-not-allowed' 
                    : isEdit 
                      ? 'bg-indigo-600 hover:bg-indigo-700 shadow-indigo-200' 
                      : 'bg-darkpink hover:bg-darkpink-hover shadow-pink-200'
                }`}
              >
                {isSubmitting ? 'Saving...' : isEdit ? 'Confirm & Successfully Update' : 'Confirm & Successfully Add'}
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="bg-white dark:bg-slate-900 rounded-[2.5rem] border border-slate-100 dark:border-slate-800 shadow-sm overflow-hidden">
        <header className="bg-slate-50/50 dark:bg-slate-800/50 p-10 border-b border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-8">
          <div>
            <h1 className="text-4xl font-black text-slate-900 dark:text-white tracking-tight">{isEdit ? 'Update Entry' : 'New Transaction'}</h1>
            <p className="text-slate-500 font-medium text-sm mt-1">Configure parameters for the shop ledger.</p>
          </div>
          {!isEdit && (
            <div className="bg-white dark:bg-slate-700 p-1.5 rounded-2xl flex gap-1 shadow-inner border border-slate-200 dark:border-slate-600">
              <button type="button" onClick={() => setTransType(TransactionType.ROBLOX)} className={`px-6 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${transType === TransactionType.ROBLOX ? 'bg-darkpink text-white shadow-lg' : 'text-slate-400 hover:text-slate-600'}`}>ROBLOX</button>
              <button type="button" onClick={() => setTransType(TransactionType.ML)} className={`px-6 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${transType === TransactionType.ML ? 'bg-darkpink text-white shadow-lg' : 'text-slate-400 hover:text-slate-600'}`}>MOBILE LEGENDS</button>
            </div>
          )}
        </header>

        <form onSubmit={handleSubmit} className="p-10 space-y-12">
          <FormSection title="Account Metadata" icon="fa-user-circle">
            <InputWrapper label="Linked Customer">
              <select value={clientId} onChange={e => setClientId(e.target.value)} className={commonInputStyles}>
                <option value="ADMIN">Guest / Manual Entry</option>
                {activeClients.map(c => <option key={c.id} value={c.id}>{c.facebookName}</option>)}
              </select>
            </InputWrapper>
            
            {clientId === 'ADMIN' ? (
              <InputWrapper label="Custom Identity">
                <input type="text" value={customClientName} onChange={e => setCustomClientName(e.target.value)} className={commonInputStyles} placeholder="Enter name..." />
              </InputWrapper>
            ) : <div />}
            
            {isEdit ? (
              <InputWrapper label="Status Management">
                <select 
                  value={statusOverride} 
                  onChange={e => setStatusOverride(e.target.value)} 
                  className={commonInputStyles}
                >
                  <option value="">System Automatic</option>
                  <option value="Processing">Processing</option>
                  <option value="Done">Done</option>
                  {transType === TransactionType.ROBLOX && <option value="Delay">Delay</option>}
                  <option value="Cancelled">Cancelled (Hide from Queue)</option>
                  {transType === TransactionType.ROBLOX && <option value="Unpending">Unpending</option>}
                </select>
              </InputWrapper>
            ) : <div />}
          </FormSection>

          {transType === TransactionType.ROBLOX ? (
            <FormSection title="Roblox Parameters" icon="fa-gamepad">
              <InputWrapper label="Username">
                <input type="text" value={robloxUser} onChange={e => setRobloxUser(e.target.value)} className={commonInputStyles} required />
              </InputWrapper>
              <InputWrapper label="Robux Quantity">
                <input type="number" value={robloxAmount === 0 ? '' : robloxAmount} onChange={e => setRobloxAmount(e.target.value === '' ? 0 : Number(e.target.value))} className={commonInputStyles} required />
              </InputWrapper>
              <InputWrapper label="Tax Handling">
                <select value={payMethod} onChange={e => setPayMethod(e.target.value as any)} className={commonInputStyles}>
                  <option value="CT">Covered Tax</option>
                  <option value="NCT">Non Covered Tax</option>
                </select>
              </InputWrapper>
              <InputWrapper label="Queue Priority">
                <select value={speed} onChange={e => setSpeed(e.target.value as any)} className={commonInputStyles}>
                  <option value={RobloxProcessingSpeed.FAST}>Fast Tier (3 Days)</option>
                  <option value={RobloxProcessingSpeed.SLOW}>Standard Tier (7 Days)</option>
                  <option value={RobloxProcessingSpeed.MINS}>Instant Tier (24 Hours)</option>
                </select>
              </InputWrapper>
            </FormSection>
          ) : (
            <FormSection title="ML Platform Details" icon="fa-bolt">
              <InputWrapper label="Character IGN">
                <input type="text" value={mlIgn} onChange={e => setMlIgn(e.target.value)} className={commonInputStyles} required />
              </InputWrapper>
              <InputWrapper label="Account ID">
                <input type="text" value={mlId} onChange={e => setMlId(e.target.value)} className={commonInputStyles} required />
              </InputWrapper>
              <InputWrapper label="Zone/Server ID">
                <input type="text" value={mlServer} onChange={e => setMlServer(e.target.value)} className={commonInputStyles} required />
              </InputWrapper>
              <InputWrapper label="Item Category">
                <select value={mlOrderType} onChange={e => setMlOrderType(e.target.value as any)} className={commonInputStyles}>
                  <option value={MLType.SKIN}>Limited Skin</option>
                  <option value={MLType.STARLIGHT}>Starlight Member</option>
                  <option value={MLType.EMOTES}>Animated Emotes</option>
                  <option value={MLType.OTHER}>Miscellaneous</option>
                </select>
              </InputWrapper>
              <InputWrapper label="Payment Record">
                <select value={mlPayStatus} onChange={e => setMlPayStatus(e.target.value as any)} className={commonInputStyles}>
                  <option value={PaymentStatus.PAID}>Full Payment Received</option>
                  <option value={PaymentStatus.HALF_PAID}>Partial Payment Received</option>
                  <option value={PaymentStatus.NOT_PAID}>No Payment Logged</option>
                </select>
              </InputWrapper>
            </FormSection>
          )}

          <div className="pt-8 border-t border-slate-100 dark:border-slate-800 grid grid-cols-1 md:grid-cols-2 gap-10 items-end">
            <InputWrapper label="Transaction Total (₱)">
              <input 
                type="number" 
                value={price === 0 ? '' : price} 
                onChange={e => setPrice(e.target.value === '' ? 0 : Number(e.target.value))} 
                className="w-full px-6 py-6 bg-pink-50 dark:bg-slate-800 rounded-3xl outline-none font-black text-3xl text-darkpink shadow-inner focus:ring-4 focus:ring-pink-100" 
                required 
              />
            </InputWrapper>
            <div className="flex gap-4">
              <button type="button" onClick={() => navigate(-1)} className="flex-1 py-5 bg-slate-100 dark:bg-slate-800 text-slate-600 rounded-3xl font-black text-xs uppercase tracking-widest hover:bg-slate-200 transition-colors">BACK</button>
              <button type="submit" className="flex-[2] py-5 bg-darkpink hover:bg-darkpink-hover text-white rounded-3xl font-black text-xs uppercase tracking-widest shadow-xl transition-all hover:scale-[1.02] active:scale-[0.98]">
                {isEdit ? 'CONFIRM UPDATE' : 'ADD TO LEDGER'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};

export default TransactionForm;
