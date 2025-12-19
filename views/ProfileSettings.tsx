
import React, { useState, useRef } from 'react';
import { AppState, UserRole, BackgroundSettings, ActivityLog } from '../types';

// Reusable Helper Components
const TabButton = ({ id, icon, label, activeTab, onClick }: { id: string, icon: string, label: string, activeTab: string, onClick: (id: any) => void }) => (
  <button 
    onClick={() => onClick(id)}
    className={`flex items-center gap-4 px-8 py-5 rounded-2xl font-black text-xs uppercase tracking-widest text-left transition-all duration-300 ${activeTab === id ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-md border border-slate-100 dark:border-slate-700 scale-[1.02]' : 'text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/80 hover:text-slate-600 dark:hover:text-slate-200'}`}
  >
    <i className={`fas ${icon} ${activeTab === id ? 'text-custom-primary' : ''}`}></i>
    {label}
  </button>
);

const FormField = ({ label, children, helper }: { label: string, children?: React.ReactNode, helper?: string }) => (
  <div className="space-y-3">
    <label className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-500 flex items-center gap-2">
      {label}
    </label>
    {children}
    {helper && <p className="text-[9px] text-slate-400 font-bold uppercase tracking-widest pl-2">{helper}</p>}
  </div>
);

const SecurityActionCard = ({ mode, icon, title, desc, onClick }: { mode: string, icon: string, title: string, desc: string, onClick: (mode: any) => void }) => (
  <button 
    onClick={() => onClick(mode)}
    className="group p-8 bg-white dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800/60 rounded-[2.5rem] text-left hover:border-custom-primary hover:shadow-2xl hover:shadow-custom-primary/10 transition-all duration-300 transform hover:-translate-y-2 dark:hover:bg-slate-800/80"
  >
    <div className="w-16 h-16 rounded-3xl bg-slate-50 dark:bg-slate-800 flex items-center justify-center mb-6 group-hover:bg-custom-primary group-hover:text-white transition-all">
      <i className={`fas ${icon} text-2xl`}></i>
    </div>
    <h4 className="text-xl font-black text-slate-900 dark:text-white uppercase tracking-tight mb-2">{title}</h4>
    <p className="text-slate-400 text-xs font-bold uppercase tracking-widest leading-relaxed">
      {desc}
    </p>
    <div className="mt-8 flex items-center justify-between">
      <span className="text-[10px] font-black text-custom-primary uppercase tracking-[0.2em]">Update Now</span>
      <i className="fas fa-arrow-right text-custom-primary opacity-0 group-hover:opacity-100 transform -translate-x-4 group-hover:translate-x-0 transition-all"></i>
    </div>
  </button>
);

interface Props {
  state: AppState;
  updateState: (updater: (prev: AppState) => AppState) => void;
  onLogout: () => void;
}

type TabType = 'branding' | 'background' | 'account' | 'logs';
type AccountMode = 'menu' | 'username' | 'password' | 'email';

const ProfileSettings: React.FC<Props> = ({ state, updateState, onLogout }) => {
  const isAdmin = state.currentUser?.role === UserRole.ADMIN;
  const [activeTab, setActiveTab] = useState<TabType>('branding');
  const [accountMode, setAccountMode] = useState<AccountMode>('menu');
  const [notification, setNotification] = useState<{ text: string, type: 'success' | 'error' | 'info' } | null>(null);
  const [logSearch, setLogSearch] = useState('');
  
  // Branding state
  const [systemName, setSystemName] = useState(state.systemSettings.systemName);
  const [primaryColor, setPrimaryColor] = useState(state.systemSettings.primaryColor);
  
  // Account state
  const [newUsername, setNewUsername] = useState(state.systemSettings.adminUsername || '');
  const [usernamePasswordConfirm, setUsernamePasswordConfirm] = useState('');
  
  // Security (Password) state
  const [newPassword, setNewPassword] = useState('');
  const [passVerificationCode, setPassVerificationCode] = useState('');
  const [passCodeSent, setPassCodeSent] = useState(false);
  const [generatedCode, setGeneratedCode] = useState('');
  
  // Email state
  const [newEmail, setNewEmail] = useState(state.systemSettings.adminEmail || '');
  const [emailVerificationCode, setEmailVerificationCode] = useState('');
  const [emailCodeSent, setEmailCodeSent] = useState(false);

  // Background state
  const [bgType, setBgType] = useState<BackgroundSettings['type']>(state.systemSettings.background?.type || 'NONE');
  const [bgUrl, setBgUrl] = useState(state.systemSettings.background?.url || '');
  const [bgOpacity, setBgOpacity] = useState(state.systemSettings.background?.opacity || 0.1);

  const avatarInputRef = useRef<HTMLInputElement>(null);
  const bgInputRef = useRef<HTMLInputElement>(null);

  const colors = [
    '#be185d', '#2563eb', '#7c3aed', '#059669', 
    '#ea580c', '#dc2626', '#0891b2', '#1e293b'
  ];

  const showNotification = (text: string, type: 'success' | 'error' | 'info' = 'success') => {
    setNotification({ text, type });
    setTimeout(() => setNotification(null), 4000);
  };

  const handleBrandingSave = () => {
    updateState(prev => {
      const log: ActivityLog = {
        id: Math.random().toString(36).substr(2, 9),
        action: 'SETTINGS_UPDATE',
        targetName: 'Branding Settings',
        details: `Updated shop name to "${systemName}" and primary color to "${primaryColor}"`,
        timestamp: Date.now(),
        adminName: prev.systemSettings.adminUsername || 'Admin'
      };
      return {
        ...prev,
        systemSettings: { ...prev.systemSettings, systemName, primaryColor },
        activityLogs: [log, ...prev.activityLogs]
      };
    });
    showNotification('Visual Look Saved!');
  };

  const handleBackgroundSave = () => {
    // Basic validation before saving to avoid potential QuotaExceededError
    // 10MB file is roughly 14M base64 characters
    if (bgUrl && bgUrl.startsWith('data:') && bgUrl.length > 14000000) {
       showNotification('Media is too large for database! Use an External URL instead.', 'error');
       return;
    }

    try {
      updateState(prev => {
        const log: ActivityLog = {
          id: Math.random().toString(36).substr(2, 9),
          action: 'SETTINGS_UPDATE',
          targetName: 'Background Settings',
          details: `Updated background to ${bgType} mode`,
          timestamp: Date.now(),
          adminName: prev.systemSettings.adminUsername || 'Admin'
        };
        return {
          ...prev,
          systemSettings: { 
            ...prev.systemSettings, 
            background: { type: bgType, url: bgUrl, opacity: bgOpacity } 
          },
          activityLogs: [log, ...prev.activityLogs]
        };
      });
      showNotification('Background applied!');
    } catch (err) {
      console.error(err);
      showNotification('Storage quota exceeded! Try a smaller image or URL.', 'error');
    }
  };

  const handleResetBackground = () => {
     setBgUrl('');
     setBgType('NONE');
     updateState(prev => ({
       ...prev,
       systemSettings: {
         ...prev.systemSettings,
         background: { type: 'NONE', url: '', opacity: 0.1 }
       }
     }));
     showNotification('Background cleared to fix performance.', 'info');
  };

  const handleBgFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      // Updated 10MB limit for local storage as requested
      if (file.size > 10 * 1024 * 1024) { 
        showNotification('File is too large for database! Max is 10MB.', 'error');
        return;
      }
      const reader = new FileReader();
      reader.onloadend = () => {
        setBgUrl(reader.result as string);
        setBgType(file.type.startsWith('video/') ? 'VIDEO' : 'IMAGE');
        showNotification(`${file.type.startsWith('video/') ? 'Video' : 'Image'} ready to be applied.`);
      };
      reader.readAsDataURL(file);
    }
  };

  const generate6DigitCode = () => Math.floor(100000 + Math.random() * 900000).toString();

  const handleSendCode = (targetEmail: string, isPasswordFlow: boolean) => {
    const code = generate6DigitCode();
    setGeneratedCode(code);
    showNotification(`Code ${code} sent to ${targetEmail} (Mock)`, 'info');
    if (isPasswordFlow) setPassCodeSent(true);
    else setEmailCodeSent(true);
  };

  const handleUpdateUsername = () => {
    const trimmedUser = newUsername.trim();
    if (!trimmedUser) {
        showNotification('Please enter a username.', 'error');
        return;
    }
    if (usernamePasswordConfirm !== state.systemSettings.adminPassword) {
      showNotification('Wrong verification password.', 'error');
      return;
    }
    updateState(prev => ({
      ...prev,
      systemSettings: { ...prev.systemSettings, adminUsername: trimmedUser }
    }));
    setUsernamePasswordConfirm('');
    setAccountMode('menu');
    showNotification('Login ID updated!');
  };

  const handleUpdatePassword = () => {
    if (!newPassword.trim()) {
      showNotification('Password cannot be empty.', 'error');
      return;
    }
    if (passVerificationCode !== generatedCode) { 
      showNotification('Invalid verification code.', 'error');
      return;
    }
    updateState(prev => ({
      ...prev,
      systemSettings: { ...prev.systemSettings, adminPassword: newPassword }
    }));
    setNewPassword('');
    setPassVerificationCode('');
    setPassCodeSent(false);
    setAccountMode('menu');
    showNotification('Security password updated!');
  };

  const handleUpdateEmail = () => {
    if (!newEmail.trim()) {
      showNotification('Email cannot be empty.', 'error');
      return;
    }
    if (emailVerificationCode !== generatedCode) { 
      showNotification('Invalid verification code.', 'error');
      return;
    }
    updateState(prev => ({
      ...prev,
      systemSettings: { ...prev.systemSettings, adminEmail: newEmail }
    }));
    setEmailVerificationCode('');
    setEmailCodeSent(false);
    setAccountMode('menu');
    showNotification('Admin Gmail updated!');
  };

  const toggleDarkMode = () => {
    updateState(prev => ({ ...prev, isDarkMode: !prev.isDarkMode }));
  };

  const handleAvatarUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      // 5MB limit for profile picture to maintain speed while allowing animated GIFs
      if (file.size > 5 * 1024 * 1024) {
        showNotification('Profile picture is too large! Max is 5MB.', 'error');
        return;
      }
      const reader = new FileReader();
      reader.onloadend = () => {
        updateState(prev => ({ 
          ...prev, 
          systemSettings: { ...prev.systemSettings, avatarUrl: reader.result as string } 
        }));
        showNotification('Profile Picture Updated!');
      };
      reader.readAsDataURL(file);
    }
  };

  // Activity Log Processing
  const filteredLogs = (state.activityLogs || [])
    .filter(log => 
      log.targetName.toLowerCase().includes(logSearch.toLowerCase()) ||
      log.action.toLowerCase().includes(logSearch.toLowerCase()) ||
      log.details.toLowerCase().includes(logSearch.toLowerCase())
    )
    .sort((a, b) => b.timestamp - a.timestamp);

  const getLogStyles = (action: string) => {
    switch (action) {
      case 'BLOCK': return 'bg-amber-50 text-amber-600 border-amber-100';
      case 'UNBLOCK': return 'bg-emerald-50 text-emerald-600 border-emerald-100';
      case 'DELETE_CLIENT': return 'bg-red-50 text-red-600 border-red-100';
      case 'DELETE_TRANSACTION': return 'bg-rose-50 text-rose-600 border-rose-100';
      case 'EDIT_TRANSACTION': return 'bg-blue-50 text-blue-600 border-blue-100';
      case 'SETTINGS_UPDATE': return 'bg-purple-50 text-purple-600 border-purple-100';
      default: return 'bg-slate-50 text-slate-500 border-slate-100';
    }
  };

  return (
    <div className="max-w-6xl mx-auto pb-32 animate-in fade-in slide-in-from-bottom-8 duration-700 relative">
      {/* Toast Alert */}
      {notification && (
        <div className="fixed top-24 right-8 z-[100] animate-in fade-in slide-in-from-right-10 duration-500">
          <div className={`backdrop-blur-xl px-8 py-4 rounded-2xl shadow-2xl flex items-center gap-4 border transition-colors ${
            notification.type === 'success' ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900 border-white/10' : 
            notification.type === 'error' ? 'bg-red-600 text-white border-red-400' :
            'bg-indigo-600 text-white border-indigo-400'
          }`}>
            <div className={`w-2 h-2 rounded-full animate-pulse ${notification.type === 'success' ? 'bg-emerald-400' : 'bg-white'}`}></div>
            <span className="text-[11px] font-black uppercase tracking-[0.2em]">{notification.text}</span>
          </div>
        </div>
      )}

      {/* Hero Header */}
      <section className="mb-12 relative">
        <div className="relative flex flex-col md:flex-row items-center gap-12 p-10 md:p-16 bg-white/60 dark:bg-slate-900/40 rounded-[3rem] border border-slate-100 dark:border-slate-800 shadow-sm backdrop-blur-md">
          <div className="relative group">
            <div 
              className="w-48 h-48 rounded-full shadow-2xl flex items-center justify-center overflow-hidden border-8 border-white dark:border-slate-800 transition-all duration-700 hover:rotate-3"
              style={{ backgroundColor: state.systemSettings.primaryColor }}
            >
              {state.systemSettings.avatarUrl ? (
                <img src={state.systemSettings.avatarUrl} alt="User" className="w-full h-full object-cover" />
              ) : (
                <i className="fas fa-user-circle text-white text-6xl"></i>
              )}
            </div>
            {isAdmin && (
              <div className="absolute -bottom-2 -right-2 z-20">
                <button 
                  onClick={() => avatarInputRef.current?.click()}
                  className="w-14 h-14 bg-white dark:bg-slate-800 rounded-2xl shadow-xl flex items-center justify-center text-slate-600 dark:text-slate-200 hover:text-custom-primary hover:scale-110 transition-all border border-slate-100 dark:border-slate-700"
                >
                  <i className="fas fa-camera text-sm"></i>
                </button>
              </div>
            )}
            <input type="file" ref={avatarInputRef} onChange={handleAvatarUpload} className="hidden" accept="image/*" title="Supports PNG, JPG, and GIF" />
          </div>
          
          <div className="flex-1 text-center md:text-left space-y-6">
            <div className="space-y-4">
              <div className="inline-flex items-center gap-2 px-3 py-1 bg-slate-100/50 dark:bg-slate-800/50 rounded-lg border border-slate-200 dark:border-slate-700">
                <div className={`w-1.5 h-1.5 rounded-full ${isAdmin ? 'bg-emerald-500' : 'bg-blue-500'}`}></div>
                <span className="text-[9px] font-black uppercase tracking-widest text-slate-500">
                  {isAdmin ? 'System Owner' : 'Verified Client'}
                </span>
              </div>
              <h1 className="text-5xl font-black text-slate-900 dark:text-white tracking-tight leading-none">
                {isAdmin ? state.systemSettings.systemName : state.currentUser?.facebookName}
              </h1>
            </div>

            <div className="flex flex-wrap items-center justify-center md:justify-start gap-4">
              <button 
                onClick={toggleDarkMode}
                className={`flex items-center gap-3 px-6 py-3 rounded-2xl border transition-all duration-300 font-black text-[10px] uppercase tracking-[0.2em] shadow-sm ${
                  state.isDarkMode 
                  ? 'bg-slate-800 border-slate-700 text-indigo-400' 
                  : 'bg-white border-slate-100 text-amber-500'
                }`}
              >
                <i className={`fas ${state.isDarkMode ? 'fa-moon' : 'fa-sun'}`}></i>
                {state.isDarkMode ? 'Night Mode' : 'Day Mode'}
              </button>

              <button 
                onClick={onLogout}
                className="flex items-center gap-3 px-6 py-3 bg-red-50 dark:bg-red-900/10 border border-red-100 dark:border-red-900/20 text-red-600 dark:text-red-400 rounded-2xl font-black text-[10px] uppercase tracking-[0.2em] hover:bg-red-600 hover:text-white transition-all shadow-sm"
              >
                <i className="fas fa-power-off"></i>
                Log Out
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Main Grid - Restricted to Admin View */}
      {isAdmin ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-3 space-y-2">
             <p className="px-6 py-2 text-[10px] font-black uppercase tracking-[0.3em] text-slate-400">Settings Hub</p>
             <TabButton id="branding" icon="fa-palette" label="Branding" activeTab={activeTab} onClick={setActiveTab} />
             <TabButton id="background" icon="fa-image" label="Backgrounds" activeTab={activeTab} onClick={setActiveTab} />
             <TabButton id="account" icon="fa-user-lock" label="Account" activeTab={activeTab} onClick={(id) => { setActiveTab(id); setAccountMode('menu'); }} />
             <TabButton id="logs" icon="fa-clock-rotate-left" label="Activity Logs" activeTab={activeTab} onClick={setActiveTab} />
          </div>

          <div className="lg:col-span-9 bg-white/90 dark:bg-slate-900/90 backdrop-blur-md rounded-[3rem] p-8 md:p-12 border border-slate-100 dark:border-slate-800 shadow-sm min-h-[600px] flex flex-col relative overflow-hidden">
            
            {/* TAB: Branding */}
            {activeTab === 'branding' && (
              <div className="space-y-12 animate-in fade-in duration-500">
                <div className="border-b border-slate-50 dark:border-slate-800 pb-8">
                  <h3 className="text-2xl font-black text-slate-900 dark:text-white uppercase tracking-tight">Identity & Theme</h3>
                  <p className="text-slate-400 text-sm font-medium mt-1">Change how your platform looks and feels.</p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-12">
                  <div className="space-y-8">
                    <FormField label="Shop Designation">
                      <input 
                        type="text" 
                        value={systemName} 
                        onChange={e => setSystemName(e.target.value)} 
                        className="w-full px-8 py-5 bg-slate-50 dark:bg-slate-800/50 border-2 border-transparent focus:border-custom-primary rounded-2xl outline-none font-black text-lg text-slate-900 dark:text-white transition-all"
                      />
                    </FormField>

                    <FormField label="Accent Color">
                      <div className="flex flex-wrap gap-3">
                        {colors.map(c => (
                          <button 
                            key={c} 
                            onClick={() => setPrimaryColor(c)} 
                            className={`w-12 h-12 rounded-xl border-4 transition-all transform hover:scale-110 active:scale-95 ${primaryColor === c ? 'border-slate-900 dark:border-white shadow-lg' : 'border-transparent shadow-sm'}`}
                            style={{ backgroundColor: c }}
                          />
                        ))}
                      </div>
                    </FormField>

                    <div className="pt-4">
                      <button 
                        onClick={handleBrandingSave}
                        className="w-full py-6 text-white rounded-3xl font-black text-xs uppercase tracking-[0.2em] shadow-xl hover:brightness-110 active:scale-95 transition-all"
                        style={{ backgroundColor: primaryColor }}
                      >
                        Save Look
                      </button>
                    </div>
                  </div>
                  
                  <div className="bg-slate-50/50 dark:bg-slate-800/30 rounded-[2.5rem] p-8 border border-slate-100 dark:border-slate-700/50 text-center flex flex-col justify-center items-center gap-6">
                    <div className="w-20 h-20 rounded-2xl flex items-center justify-center text-3xl" style={{ backgroundColor: primaryColor + '20', color: primaryColor }}>
                      <i className="fas fa-shapes"></i>
                    </div>
                    <div>
                      <h4 className="font-black text-slate-900 dark:text-white uppercase tracking-tight">Theme Preview</h4>
                      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-1">Logo and GIFs appear instantly here and in sidebars.</p>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* TAB: Background Customization */}
            {activeTab === 'background' && (
              <div className="space-y-12 animate-in fade-in duration-500">
                <div className="border-b border-slate-50 dark:border-slate-800 pb-8 flex items-center justify-between">
                  <div>
                    <h3 className="text-2xl font-black text-slate-900 dark:text-white uppercase tracking-tight">System Background</h3>
                    <p className="text-slate-400 text-sm font-medium mt-1">Apply full-screen image or video backgrounds.</p>
                  </div>
                  <button 
                    onClick={handleResetBackground}
                    className="px-4 py-2 bg-red-50 dark:bg-red-900/10 text-red-600 dark:text-red-400 rounded-xl text-[9px] font-black uppercase border border-red-100 dark:border-red-900/30 hover:bg-red-600 hover:text-white transition-all"
                  >
                    Reset & Clear
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-12">
                  <div className="space-y-8">
                    <FormField label="Background Mode">
                      <div className="flex gap-2 p-1.5 bg-slate-100 dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700">
                        {(['NONE', 'IMAGE', 'VIDEO'] as const).map(mode => (
                          <button 
                            key={mode} 
                            onClick={() => setBgType(mode)}
                            className={`flex-1 py-3 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${bgType === mode ? 'bg-white dark:bg-slate-700 text-custom-primary shadow-sm' : 'text-slate-400 hover:text-slate-600'}`}
                          >
                            {mode}
                          </button>
                        ))}
                      </div>
                    </FormField>

                    <div className="space-y-6">
                      <FormField label="Method 1: Direct URL (Recommended)" helper="Paste a direct link to a video or image hosted online.">
                        <input 
                          type="url" 
                          value={bgUrl.startsWith('data:') ? '' : bgUrl} 
                          onChange={e => {
                            setBgUrl(e.target.value);
                            // Auto-detect type if possible
                            if (e.target.value.match(/\.(mp4|webm|ogg)$/i)) setBgType('VIDEO');
                            else if (e.target.value.match(/\.(jpg|jpeg|png|webp|gif)$/i)) setBgType('IMAGE');
                          }}
                          placeholder="https://example.com/video.mp4"
                          className="w-full px-6 py-4 bg-white dark:bg-slate-800 border-2 border-slate-200 dark:border-slate-700 rounded-2xl outline-none font-bold text-sm focus:border-custom-primary transition-all"
                        />
                      </FormField>

                      <div className="relative py-2">
                        <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-slate-100 dark:border-slate-800"></div></div>
                        <div className="relative flex justify-center"><span className="bg-white dark:bg-slate-900 px-4 text-[9px] font-black text-slate-300 uppercase tracking-widest">OR</span></div>
                      </div>

                      <FormField label="Method 2: Upload Local File" helper="Strict 10MB limit to prevent storage errors.">
                        <button 
                          onClick={() => bgInputRef.current?.click()}
                          className="w-full py-5 bg-white dark:bg-slate-800 border-2 border-dashed border-slate-200 dark:border-slate-700 rounded-2xl flex items-center justify-center gap-3 text-slate-500 hover:border-custom-primary hover:text-custom-primary transition-all group"
                        >
                          <i className="fas fa-cloud-arrow-up text-xl group-hover:scale-125 transition-transform"></i>
                          <span className="text-xs font-black uppercase tracking-widest">Select File</span>
                        </button>
                        <input type="file" ref={bgInputRef} onChange={handleBgFileUpload} className="hidden" accept="image/*,video/*" />
                      </FormField>
                    </div>

                    <FormField label="Overlay Intensity">
                      <div className="flex items-center gap-6">
                        <input 
                          type="range" min="0" max="0.5" step="0.01" 
                          value={bgOpacity} 
                          onChange={(e) => setBgOpacity(parseFloat(e.target.value))} 
                          className="flex-1 accent-custom-primary"
                        />
                        <span className="w-12 text-center text-[10px] font-black font-mono text-slate-500">{(bgOpacity * 100).toFixed(0)}%</span>
                      </div>
                    </FormField>

                    <button 
                      onClick={handleBackgroundSave}
                      className="w-full py-6 bg-slate-900 dark:bg-white text-white dark:text-slate-900 rounded-3xl font-black text-xs uppercase tracking-[0.2em] shadow-xl hover:scale-[1.01] active:scale-95 transition-all"
                    >
                      Apply Background
                    </button>
                  </div>

                  <div className="space-y-6">
                     <p className="text-[10px] font-black uppercase tracking-[0.3em] text-slate-400">Real-time Preview</p>
                     <div className="aspect-video bg-slate-50 dark:bg-slate-800 rounded-[2.5rem] border-4 border-white dark:border-slate-700 shadow-2xl overflow-hidden relative">
                        {bgUrl ? (
                          bgType === 'VIDEO' ? (
                            <video src={bgUrl} key={bgUrl} autoPlay loop muted playsInline className="w-full h-full object-cover" />
                          ) : (
                            <img src={bgUrl} alt="preview" className="w-full h-full object-cover" />
                          )
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-slate-200 dark:text-slate-700">
                            <i className="fas fa-panorama text-7xl opacity-20"></i>
                          </div>
                        )}
                        <div className="absolute inset-0 bg-slate-900 pointer-events-none transition-opacity" style={{ opacity: bgOpacity }}></div>
                     </div>
                     {bgUrl.startsWith('data:') && (
                        <div className="p-4 bg-amber-50 dark:bg-amber-900/10 rounded-2xl border border-amber-100 dark:border-amber-900/30">
                           <p className="text-[9px] font-bold text-amber-600 dark:text-amber-400 uppercase leading-relaxed">
                             <i className="fas fa-triangle-exclamation mr-2"></i>
                             Local storage mode. Large files may cause performance lag or "White Screen" errors. Use External URLs for best results.
                           </p>
                        </div>
                     )}
                  </div>
                </div>
              </div>
            )}

            {/* TAB: Account Settings */}
            {activeTab === 'account' && (
              <div className="space-y-12 animate-in fade-in duration-500">
                <div className="border-b border-slate-50 dark:border-slate-800 pb-8 flex items-center justify-between">
                  <div>
                    <h3 className="text-2xl font-black text-slate-900 dark:text-white uppercase tracking-tight">Security & Credentials</h3>
                    <p className="text-slate-400 text-sm font-medium mt-1">Manage how you access your admin account.</p>
                  </div>
                  {accountMode !== 'menu' && (
                    <button onClick={() => setAccountMode('menu')} className="px-6 py-3 bg-slate-100 dark:bg-slate-800 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all">Back</button>
                  )}
                </div>

                {accountMode === 'menu' && (
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    <SecurityActionCard mode="username" icon="fa-user-gear" title="Admin ID" desc="Change your login username." onClick={setAccountMode} />
                    <SecurityActionCard mode="password" icon="fa-key" title="Password" desc="Secure your account access." onClick={setAccountMode} />
                    <SecurityActionCard mode="email" icon="fa-envelope" title="Gmail" desc="Update notification email." onClick={setAccountMode} />
                  </div>
                )}

                {accountMode === 'username' && (
                  <div className="max-w-xl mx-auto w-full space-y-8 p-10 bg-slate-50 dark:bg-slate-800/50 rounded-[2.5rem] border border-slate-100 dark:border-slate-700">
                    <FormField label="New Admin Username">
                      <input type="text" value={newUsername} onChange={e => setNewUsername(e.target.value)} className="w-full px-8 py-5 bg-white dark:bg-slate-900 rounded-2xl outline-none font-bold text-lg focus:ring-2 focus:ring-custom-primary/20" />
                    </FormField>
                    <FormField label="Current Password Verification">
                      <input type="password" value={usernamePasswordConfirm} onChange={e => setUsernamePasswordConfirm(e.target.value)} className="w-full px-8 py-5 bg-white dark:bg-slate-900 rounded-2xl outline-none font-bold text-lg" placeholder="••••••••" />
                    </FormField>
                    <button onClick={handleUpdateUsername} className="w-full py-6 bg-darkpink text-white rounded-3xl font-black text-xs uppercase tracking-widest">Update Login ID</button>
                  </div>
                )}

                {accountMode === 'password' && (
                  <div className="max-w-xl mx-auto w-full space-y-8 p-10 bg-slate-50 dark:bg-slate-800/50 rounded-[2.5rem] border border-slate-100 dark:border-slate-700">
                    <FormField label="New Secure Password">
                      <input type="password" value={newPassword} onChange={e => setNewPassword(e.target.value)} className="w-full px-8 py-5 bg-white dark:bg-slate-900 rounded-2xl outline-none font-bold text-lg focus:ring-2 focus:ring-custom-primary/20" placeholder="New Password" />
                    </FormField>
                    
                    {passCodeSent ? (
                      <FormField label="Verification Code" helper="Check your admin Gmail for the 6-digit code.">
                        <input type="text" value={passVerificationCode} onChange={e => setPassVerificationCode(e.target.value)} className="w-full px-8 py-5 bg-white dark:bg-slate-900 rounded-2xl outline-none font-black text-2xl tracking-[0.5em] text-center" placeholder="000000" maxLength={6} />
                      </FormField>
                    ) : (
                      <div className="p-6 bg-blue-50 dark:bg-blue-900/10 rounded-2xl border border-blue-100 dark:border-blue-800/30">
                        <p className="text-[10px] font-bold text-blue-600 uppercase tracking-widest leading-relaxed">
                          A verification code will be sent to <strong>{state.systemSettings.adminEmail}</strong> to confirm your identity.
                        </p>
                      </div>
                    )}

                    <button 
                      onClick={passCodeSent ? handleUpdatePassword : () => handleSendCode(state.systemSettings.adminEmail || '', true)} 
                      className="w-full py-6 bg-darkpink text-white rounded-3xl font-black text-xs uppercase tracking-widest shadow-xl hover:scale-[1.01] active:scale-95 transition-all"
                    >
                      {passCodeSent ? 'Verify & Successfully Update' : 'Send Verification Code'}
                    </button>
                  </div>
                )}

                {accountMode === 'email' && (
                  <div className="max-w-xl mx-auto w-full space-y-8 p-10 bg-slate-50 dark:bg-slate-800/50 rounded-[2.5rem] border border-slate-100 dark:border-slate-700">
                    <FormField label="New Admin Gmail">
                      <input type="email" value={newEmail} onChange={e => setNewEmail(e.target.value)} className="w-full px-8 py-5 bg-white dark:bg-slate-900 rounded-2xl outline-none font-bold text-lg focus:ring-2 focus:ring-custom-primary/20" placeholder="example@gmail.com" />
                    </FormField>
                    
                    {emailCodeSent ? (
                      <FormField label="Verification Code" helper="Check your new Gmail for the verification code.">
                        <input type="text" value={emailVerificationCode} onChange={e => setEmailVerificationCode(e.target.value)} className="w-full px-8 py-5 bg-white dark:bg-slate-900 rounded-2xl outline-none font-black text-2xl tracking-[0.5em] text-center" placeholder="000000" maxLength={6} />
                      </FormField>
                    ) : (
                      <div className="p-6 bg-blue-50 dark:bg-blue-900/10 rounded-2xl border border-blue-100 dark:border-blue-800/30">
                        <p className="text-[10px] font-bold text-blue-600 uppercase tracking-widest leading-relaxed">
                          We will send a code to your new email to verify ownership.
                        </p>
                      </div>
                    )}

                    <button 
                      onClick={emailCodeSent ? handleUpdateEmail : () => handleSendCode(newEmail, false)} 
                      className="w-full py-6 bg-darkpink text-white rounded-3xl font-black text-xs uppercase tracking-widest shadow-xl hover:scale-[1.01] active:scale-95 transition-all"
                    >
                      {emailCodeSent ? 'Verify & Successfully Update' : 'Verify New Gmail'}
                    </button>
                  </div>
                )}
              </div>
            )}

            {activeTab === 'logs' && (
              <div className="space-y-10 animate-in fade-in duration-500 h-full flex flex-col">
                <div className="border-b border-slate-50 dark:border-slate-800 pb-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
                  <div>
                    <h3 className="text-2xl font-black text-slate-900 dark:text-white uppercase tracking-tight">Audit Trail</h3>
                    <p className="text-slate-400 text-sm font-medium mt-1">Full historical log of all administrative actions.</p>
                  </div>
                  <div className="relative w-full md:w-72">
                    <i className="fas fa-search absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"></i>
                    <input 
                      type="text" 
                      placeholder="Search logs..." 
                      value={logSearch}
                      onChange={(e) => setLogSearch(e.target.value)}
                      className="w-full pl-12 pr-5 py-4 bg-slate-50 dark:bg-slate-800 rounded-2xl outline-none border-2 border-transparent focus:border-custom-primary text-sm font-bold transition-all"
                    />
                  </div>
                </div>

                <div className="flex-1 overflow-y-auto pr-2 space-y-4 max-h-[600px] scroll-smooth">
                  {filteredLogs.map(log => (
                    <div key={log.id} className="p-6 bg-slate-50 dark:bg-slate-800/50 rounded-[2rem] border border-slate-100 dark:border-slate-800 hover:border-custom-primary/30 transition-all flex flex-col sm:flex-row gap-6">
                      <div className="flex-shrink-0 flex sm:flex-col items-center sm:items-start gap-3">
                         <span className={`px-4 py-2 rounded-xl text-[9px] font-black uppercase border tracking-widest ${getLogStyles(log.action)}`}>
                           {log.action.replace('_', ' ')}
                         </span>
                         <div className="text-right sm:text-left">
                            <p className="text-[10px] font-bold text-slate-400 uppercase">{new Date(log.timestamp).toLocaleDateString()}</p>
                            <p className="text-[9px] font-black text-slate-300 uppercase">{new Date(log.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</p>
                         </div>
                      </div>
                      <div className="flex-1">
                         <p className="text-sm font-black text-slate-900 dark:text-slate-200 uppercase tracking-tight mb-1">{log.targetName}</p>
                         <p className="text-xs font-medium text-slate-500 dark:text-slate-400 leading-relaxed">{log.details}</p>
                      </div>
                      <div className="flex-shrink-0 flex items-center gap-2 px-4 py-2 bg-white dark:bg-slate-900 rounded-xl border border-slate-100 dark:border-slate-800 h-fit self-end sm:self-center">
                         <i className="fas fa-user-shield text-[10px] text-custom-primary"></i>
                         <span className="text-[9px] font-black text-slate-500 uppercase">{log.adminName}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="p-12 text-center bg-white/60 dark:bg-slate-900/40 rounded-[3rem] border border-slate-100 dark:border-slate-800 backdrop-blur-md">
           <i className="fas fa-user-check text-5xl text-darkpink mb-6 opacity-20"></i>
           <p className="text-sm font-black text-slate-500 uppercase tracking-widest leading-relaxed">
             Verified Profile Session &bull; {state.currentUser?.facebookName}
           </p>
           <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-2">
             All administrative settings are restricted to shop owners.
           </p>
        </div>
      )}
    </div>
  );
};

export default ProfileSettings;
