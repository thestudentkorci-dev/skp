export type Gender = 'Male' | 'Female';
export type PostKind = 'post' | 'reel' | 'live';
export type KycStatus = 'none' | 'pending' | 'approved' | 'rejected';
export type RequestStatus = 'pending' | 'approved' | 'rejected';

export interface UserDoc {
  uid: string;
  fullName: string;
  username: string;
  email: string;
  phone: string;
  gender: Gender;
  photoURL: string;
  bio: string;
  golden: boolean;
  role: 'user' | 'admin';
  warnings: number;
  banned: boolean;
  verified: boolean;
  kycStatus: KycStatus;
  level: number;
  trustScore: number;
  searchKeys: string[];
  createdAt: number;
  updatedAt: number;
}

export interface WalletDoc {
  uid: string;
  coinBalance: number;
  usdBalance: number;
  updatedAt: number;
}

export interface LedgerEntry {
  id: string;
  uid: string;
  type: 'deposit' | 'withdraw' | 'call' | 'chat' | 'gift' | 'game' | 'refund' | 'bonus';
  amount: number;
  status: RequestStatus | 'completed';
  note: string;
  createdAt: number;
}

export interface DepositRequest {
  id: string;
  uid: string;
  username: string;
  amount: number;
  coins: number;
  method: string;
  txId: string;
  slipUrl: string;
  status: RequestStatus;
  createdAt: number;
}

export interface WithdrawRequest {
  id: string;
  uid: string;
  username: string;
  amount: number;
  fee: number;
  net: number;
  method: string;
  accountNumber: string;
  kycVerified: boolean;
  otpVerified: boolean;
  status: RequestStatus;
  createdAt: number;
}

export interface PostDoc {
  id: string;
  authorId: string;
  authorName: string;
  authorPhoto: string;
  authorGender: Gender;
  kind: PostKind;
  caption: string;
  mediaUrl: string;
  location: string;
  feeling: string;
  tags: string[];
  isLive: boolean;
  status: 'approved' | 'blocked';
  reactions: Record<string, number>;
  commentCount: number;
  views: number;
  createdAt: number;
}

export interface CommentDoc {
  id: string;
  postId: string;
  authorId: string;
  authorName: string;
  authorPhoto: string;
  text: string;
  createdAt: number;
}

export interface NotificationDoc {
  id: string;
  uid: string;
  title: string;
  body: string;
  link: string;
  read: boolean;
  createdAt: number;
}

export interface ProductDoc {
  id: string;
  name: string;
  price: number;
  category: string;
  imageUrl: string;
  rating: number;
  active: boolean;
}

export interface ChatMessage {
  id: string;
  chatId: string;
  from: string;
  to: string;
  kind: 'text' | 'image' | 'voice' | 'gift';
  text: string;
  mediaUrl: string;
  createdAt: number;
}

export interface ConversationDoc {
  id: string;
  participants: string[];
  withUser: string;
  withName: string;
  withPhoto: string;
  lastMessage: string;
  updatedAt: number;
}

export interface ApiConfig {
  cloudinaryCloudName: string;
  cloudinaryUploadPreset: string;
  cloudinaryApiKey: string;
  cloudinaryApiSecret: string;
  agoraAppId: string;
  agoraCertificate: string;
  smtpHost: string;
  smtpPort: string;
  smtpUser: string;
  smtpPass: string;
  fcmServerKey: string;
  googleClientId: string;
  googleClientSecret: string;
  apiBaseUrl: string;
  webhookUrl: string;
}

export type SettingsMap = Record<string, string | number | boolean>;

export interface SignUpInput {
  fullName: string;
  username: string;
  email: string;
  phone: string;
  gender: Gender;
  password: string;
  photoURL?: string;
}
