
import { AppState, Client, Transaction, UserRole, ClientStatus, TransactionType, RobloxStatus, Language } from './types';

const API_URL = 'api.php';

export const initialState: AppState = {
  clients: [],
  transactions: [],
  activityLogs: [],
  currentUser: null,
  isDarkMode: false,
  selectedLanguage: 'EN',
  systemSettings: {
    systemName: 'SHAY SHAI BNS',
    primaryColor: '#be185d',
    avatarUrl: undefined,
    adminUsername: 'admin',
    adminPassword: 'admin123',
    adminEmail: 'angelobuquis@gmail.com',
    emailConfig: {
      serviceId: '',
      templateId: '',
      publicKey: '',
      isConnected: false
    },
    background: {
      type: 'NONE',
      url: '',
      opacity: 0.1
    }
  }
};

export const loadStoreFromServer = async (): Promise<AppState> => {
  try {
    const response = await fetch(API_URL);
    if (!response.ok) throw new Error('Server response not OK');
    const parsed = await response.json();
    
    return {
      ...initialState,
      ...parsed,
      clients: Array.isArray(parsed.clients) ? parsed.clients : [],
      transactions: Array.isArray(parsed.transactions) ? parsed.transactions : [],
      activityLogs: Array.isArray(parsed.activityLogs) ? parsed.activityLogs : [],
      selectedLanguage: parsed.selectedLanguage || 'EN',
      systemSettings: {
        ...initialState.systemSettings,
        ...(parsed.systemSettings || {}),
        background: {
          ...initialState.systemSettings.background,
          ...(parsed.systemSettings?.background || {})
        }
      }
    };
  } catch (e) {
    console.warn("Could not reach PHP backend, falling back to local defaults", e);
    return initialState;
  }
};

export const saveStoreToServer = async (state: AppState) => {
  try {
    const response = await fetch(API_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        clients: state.clients,
        transactions: state.transactions,
        activityLogs: state.activityLogs,
        systemSettings: state.systemSettings,
        isDarkMode: state.isDarkMode,
        selectedLanguage: state.selectedLanguage
      })
    });
    
    if (!response.ok) {
       console.error("Server save failed", await response.text());
    }
  } catch (e) {
    console.error("Failed to sync with PHP backend", e);
  }
};

export const getRobloxStatus = (transaction: Transaction, clients: Client[]): string => {
  if (transaction.type !== TransactionType.ROBLOX) return 'N/A';
  
  if (transaction.isCancelled) return RobloxStatus.CANCELLED;
  if (transaction.statusOverride === RobloxStatus.DONE) return RobloxStatus.DONE;
  if (transaction.statusOverride === RobloxStatus.CANCELLED) return RobloxStatus.CANCELLED;
  if (transaction.statusOverride) return transaction.statusOverride;

  const now = Date.now();
  const created = transaction.createdAt;
  const elapsedDays = (now - created) / (1000 * 60 * 60 * 24);

  let speedThresholdDays = 0;
  if (transaction.speed === 'FAST') speedThresholdDays = 3;
  else if (transaction.speed === 'SLOW') speedThresholdDays = 7;
  else if (transaction.speed === 'MINS') speedThresholdDays = 1;

  if (elapsedDays < speedThresholdDays) {
    return RobloxStatus.PROCESSING;
  } else if (elapsedDays < speedThresholdDays + 5) {
    return RobloxStatus.UNPENDING;
  } else if (elapsedDays < speedThresholdDays + 5 + 1) {
    return RobloxStatus.DONE;
  } else {
    return 'Expired';
  }
};

export const getMLStatus = (transaction: Transaction): string => {
  if (transaction.type !== TransactionType.ML) return 'N/A';
  
  if (transaction.isCancelled) return 'Cancelled';
  if (transaction.statusOverride === 'Done') return 'Done';
  if (transaction.statusOverride === 'Cancelled') return 'Cancelled';
  if (transaction.statusOverride) return transaction.statusOverride;

  const now = Date.now();
  const created = transaction.createdAt;
  const elapsedDays = (now - created) / (1000 * 60 * 60 * 24);

  if (elapsedDays < 8) {
    return 'Processing';
  } else if (elapsedDays < 9) {
    return 'Done';
  } else {
    return 'Expired';
  }
};
