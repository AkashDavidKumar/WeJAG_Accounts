export type MemberRole = 'Admin' | 'Viewer';

export interface Member {
  MemberID: string;
  Name: string;
  Role: MemberRole;
}

export type TransactionType = 'Expense' | 'Income' | 'Capital Contribution';

export type TransactionCategory =
  | 'Hosting/Cloud'
  | 'Domains'
  | 'Software/Tools'
  | 'Marketing'
  | 'Legal'
  | 'Hardware'
  | 'Misc'
  | 'Others'
  | (string & {});

export type SplitMode = 'Equal' | 'Custom';
export type RecordStatus = 'Active' | 'Cancelled';

export interface Transaction {
  ID: string;
  Date: string; // YYYY-MM-DD
  Title: string;
  Category: TransactionCategory;
  Type: TransactionType;
  TotalAmount: number;
  PaidBy: string; // Member Name or MemberID (we match flexibly)
  SplitMode: SplitMode;
  ShareM1: number;
  ShareM2: number;
  ShareM3: number;
  ReceiptURL: string;
  Status: RecordStatus;
  Notes: string;
  CreatedAt: string;
  UpdatedAt: string;
}

export type PaymentMode = 'UPI' | 'Bank Transfer' | 'Cash' | 'Other';

export interface Settlement {
  ID: string;
  Date: string; // YYYY-MM-DD
  FromMember: string;
  ToMember: string;
  Amount: number;
  PaymentMode: PaymentMode;
  ProofURL: string;
  Status: RecordStatus;
  Notes: string;
  CreatedAt: string;
}

export interface AppData {
  members: Member[];
  transactions: Transaction[];
  settlements: Settlement[];
}

export interface FileUploadPayload {
  name: string;
  mimeType: string;
  base64: string;
}

export interface TransactionInput {
  id?: string;
  date: string;
  title: string;
  category: TransactionCategory;
  type: TransactionType;
  totalAmount: number;
  paidBy: string;
  splitMode: SplitMode;
  shareM1: number;
  shareM2: number;
  shareM3: number;
  receiptUrl?: string;
  receiptFile?: FileUploadPayload | null;
  notes: string;
}

export interface SettlementInput {
  date: string;
  fromMember: string;
  toMember: string;
  amount: number;
  paymentMode: PaymentMode;
  proofUrl?: string;
  proofFile?: FileUploadPayload | null;
  notes: string;
}

export interface MemberBalance {
  member: Member;
  totalPaid: number;
  totalShare: number;
  settlementsSent: number;
  settlementsReceived: number;
  netBalance: number;
}

export interface TransferSuggestion {
  from: Member;
  to: Member;
  amount: number;
}

export interface FinancialSummary {
  totalSpendAllTime: number;
  totalSpendCurrentMonth: number;
  totalIncomeAllTime: number;
  totalCapitalAllTime: number;
  pendingSettlementsTotal: number;
  memberBalances: MemberBalance[];
  suggestedTransfers: TransferSuggestion[];
}
