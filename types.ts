
export enum UserRole {
  ADMIN = 'ADMIN',
  CLIENT = 'CLIENT'
}

export type Language = 'EN' | 'TL' | 'CEB';

export enum ClientStatus {
  PENDING = 'PENDING',
  APPROVED = 'APPROVED',
  BLOCKED = 'BLOCKED',
  DECLINED = 'DECLINED'
}

export enum RobloxProcessingSpeed {
  FAST = 'FAST',
  SLOW = 'SLOW',
  MINS = 'MINS'
}

export enum RobloxStatus {
  PROCESSING = 'Processing',
  UNPENDING = 'Unpending',
  DONE = 'Done',
  DELAY = 'Delay',
  CANCELLED = 'Cancelled'
}

export enum TransactionType {
  ROBLOX = 'ROBLOX',
  ML = 'MOBILE_LEGEND'
}

export enum MLType {
  SKIN = 'SKIN',
  STARLIGHT = 'STARLIGHT',
  EMOTES = 'EMOTES',
  OTHER = 'OTHER'
}

export enum PaymentStatus {
  PAID = 'PAID',
  HALF_PAID = 'HALF_PAID',
  NOT_PAID = 'NOT_PAID'
}

export interface Client {
  id: string;
  facebookName: string;
  status: ClientStatus;
  createdAt: number;
}

export interface RobloxTransaction {
  id: string;
  clientId: string;
  clientName: string; 
  robloxUsername: string;
  amount: number;
  paymentMethod: 'CT' | 'NCT';
  speed: RobloxProcessingSpeed;
  price: number;
  createdAt: number;
  type: TransactionType.ROBLOX;
  isCancelled?: boolean;
  statusOverride?: string; 
}

export interface MLTransaction {
  id: string;
  clientId: string;
  facebook: string;
  mlId: string;
  ign: string;
  serverId: string;
  mlType: MLType;
  paymentStatus: PaymentStatus;
  price: number;
  createdAt: number;
  type: TransactionType.ML;
  clientName: string;
  isCancelled?: boolean;
  statusOverride?: string; 
}

export type Transaction = (RobloxTransaction | MLTransaction);

export interface ActivityLog {
  id: string;
  action: 'BLOCK' | 'UNBLOCK' | 'DELETE_CLIENT' | 'DELETE_TRANSACTION' | 'EDIT_TRANSACTION' | 'SETTINGS_UPDATE';
  targetName: string;
  details: string;
  timestamp: number;
  adminName: string;
}

export interface BackgroundSettings {
  type: 'IMAGE' | 'VIDEO' | 'NONE';
  url: string;
  opacity: number;
}

export interface EmailServiceConfig {
  serviceId?: string;
  templateId?: string;
  publicKey?: string;
  isConnected: boolean;
}

export interface SystemSettings {
  systemName: string;
  primaryColor: string;
  avatarUrl?: string;
  adminUsername?: string;
  adminPassword?: string;
  adminEmail?: string;
  emailConfig?: EmailServiceConfig;
  background?: BackgroundSettings;
}

export interface AppState {
  clients: Client[];
  transactions: Transaction[];
  activityLogs: ActivityLog[];
  currentUser: { role: UserRole; facebookName?: string } | null;
  isDarkMode: boolean;
  systemSettings: SystemSettings;
  selectedLanguage: Language;
}
