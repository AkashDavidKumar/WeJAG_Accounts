import type {
  AppData,
  FileUploadPayload,
  MemberRole,
  Settlement,
  SettlementInput,
  Transaction,
  TransactionInput,
} from '../types';
import { computeEqualSplit } from '../utils/finance';

const API_URL = (import.meta.env.VITE_API_URL || '').trim();
export const IS_MOCK_MODE = API_URL.length === 0;

// ---------------------------------------------------------------------------
// Realistic In-Memory Mock Data (used when VITE_API_URL is empty)
// ---------------------------------------------------------------------------

const MOCK_USERS: { username: string; password: string; role: MemberRole }[] = [
  { username: 'admin', password: 'admin123', role: 'Admin' },
  { username: 'founder2', password: 'view123', role: 'Viewer' },
  { username: 'founder3', password: 'view123', role: 'Viewer' },
];

const nowMonthPrefix = (() => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
})();

let mockStore: AppData = {
  members: [
    { MemberID: 'M1', Name: 'Aarav Mehta', Role: 'Admin' },
    { MemberID: 'M2', Name: 'Diya Sharma', Role: 'Viewer' },
    { MemberID: 'M3', Name: 'Rohan Nair', Role: 'Viewer' },
  ],
  transactions: [
    {
      ID: 'TX-MOCK-001',
      Date: `${nowMonthPrefix}-02`,
      Title: 'AWS Production Cluster & RDS',
      Category: 'Hosting/Cloud',
      Type: 'Expense',
      TotalAmount: 14400,
      PaidBy: 'Aarav Mehta',
      SplitMode: 'Equal',
      ShareM1: 4800,
      ShareM2: 4800,
      ShareM3: 4800,
      ReceiptURL: 'https://drive.google.com/file/d/mock-aws-invoice/view',
      Status: 'Active',
      Notes: 'Monthly cloud infra bill',
      CreatedAt: `${nowMonthPrefix}-02T10:15:00.000Z`,
      UpdatedAt: `${nowMonthPrefix}-02T10:15:00.000Z`,
    },
    {
      ID: 'TX-MOCK-002',
      Date: `${nowMonthPrefix}-05`,
      Title: 'Figma Pro & Linear Workspace',
      Category: 'Software/Tools',
      Type: 'Expense',
      TotalAmount: 5400,
      PaidBy: 'Diya Sharma',
      SplitMode: 'Equal',
      ShareM1: 1800,
      ShareM2: 1800,
      ShareM3: 1800,
      ReceiptURL: 'https://drive.google.com/file/d/mock-figma-receipt/view',
      Status: 'Active',
      Notes: '3 seats annual prorated',
      CreatedAt: `${nowMonthPrefix}-05T14:20:00.000Z`,
      UpdatedAt: `${nowMonthPrefix}-05T14:20:00.000Z`,
    },
    {
      ID: 'TX-MOCK-003',
      Date: `${nowMonthPrefix}-08`,
      Title: 'wejag.io Domain Renewal (2 yrs)',
      Category: 'Domains',
      Type: 'Expense',
      TotalAmount: 7200,
      PaidBy: 'Aarav Mehta',
      SplitMode: 'Custom',
      ShareM1: 3000,
      ShareM2: 2100,
      ShareM3: 2100,
      ReceiptURL: '',
      Status: 'Active',
      Notes: 'Cloudflare Registrar',
      CreatedAt: `${nowMonthPrefix}-08T09:00:00.000Z`,
      UpdatedAt: `${nowMonthPrefix}-08T09:00:00.000Z`,
    },
    {
      ID: 'TX-MOCK-004',
      Date: '2026-11-18',
      Title: 'MCA Incorporation & DSC Filing',
      Category: 'Legal',
      Type: 'Expense',
      TotalAmount: 18000,
      PaidBy: 'Rohan Nair',
      SplitMode: 'Equal',
      ShareM1: 6000,
      ShareM2: 6000,
      ShareM3: 6000,
      ReceiptURL: 'https://drive.google.com/file/d/mock-legal-fee/view',
      Status: 'Active',
      Notes: 'CA & filing charges',
      CreatedAt: '2026-11-18T11:30:00.000Z',
      UpdatedAt: '2026-11-18T11:30:00.000Z',
    },
    {
      ID: 'TX-MOCK-005',
      Date: '2026-11-24',
      Title: 'Meta Launch Ad Test (Cancelled)',
      Category: 'Marketing',
      Type: 'Expense',
      TotalAmount: 3500,
      PaidBy: 'Diya Sharma',
      SplitMode: 'Equal',
      ShareM1: 1166.67,
      ShareM2: 1166.67,
      ShareM3: 1166.66,
      ReceiptURL: '',
      Status: 'Cancelled',
      Notes: 'Duplicate entry',
      CreatedAt: '2026-11-24T16:00:00.000Z',
      UpdatedAt: '2026-11-24T16:10:00.000Z',
    },
    {
      ID: 'TX-MOCK-006',
      Date: `${nowMonthPrefix}-11`,
      Title: 'Beta Design Sprint Retainer',
      Category: 'Misc',
      Type: 'Income',
      TotalAmount: 45000,
      PaidBy: 'Aarav Mehta',
      SplitMode: 'Equal',
      ShareM1: 15000,
      ShareM2: 15000,
      ShareM3: 15000,
      ReceiptURL: '',
      Status: 'Active',
      Notes: 'Early client milestone invoice #01',
      CreatedAt: `${nowMonthPrefix}-11T12:00:00.000Z`,
      UpdatedAt: `${nowMonthPrefix}-11T12:00:00.000Z`,
    },
  ],
  settlements: [
    {
      ID: 'STL-MOCK-001',
      Date: `${nowMonthPrefix}-09`,
      FromMember: 'Diya Sharma',
      ToMember: 'Aarav Mehta',
      Amount: 4500,
      PaymentMode: 'UPI',
      ProofURL: 'https://drive.google.com/file/d/mock-upi-proof/view',
      Status: 'Active',
      Notes: 'Partial cloud reimbursement via GPay',
      CreatedAt: `${nowMonthPrefix}-09T18:45:00.000Z`,
    },
  ],
};

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function cloneMockData(): AppData {
  return {
    members: mockStore.members.map((m) => ({ ...m })),
    transactions: mockStore.transactions.map((t) => ({ ...t })),
    settlements: mockStore.settlements.map((s) => ({ ...s })),
  };
}

// ---------------------------------------------------------------------------
// CORS-Safe Apps Script Fetch Helper
// ---------------------------------------------------------------------------

async function postToAppsScript<T>(
  action: string,
  token: string,
  payload?: unknown
): Promise<T> {
  const response = await fetch(API_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'text/plain;charset=utf-8',
    },
    body: JSON.stringify({ action, token, payload }),
  });

  if (!response.ok) {
    throw new Error(`Network error (${response.status})`);
  }

  const data = await response.json();
  if (!data.success) {
    throw new Error(data.error || 'Request failed');
  }
  return data as T;
}

// ---------------------------------------------------------------------------
// Public API Methods
// ---------------------------------------------------------------------------

export async function verifyAuth(
  username: string,
  password: string
): Promise<{ role: MemberRole; username: string; token: string }> {
  const cleanUser = username.trim();
  if (!cleanUser || !password) {
    throw new Error('Please enter both username and password.');
  }

  if (IS_MOCK_MODE) {
    await sleep(350);
    const matched = MOCK_USERS.find(
      (u) =>
        u.username.toLowerCase() === cleanUser.toLowerCase() &&
        u.password === password
    );
    if (!matched) {
      throw new Error(
        'Invalid credentials. Try admin / admin123 or founder2 / view123 in demo mode.'
      );
    }
    return {
      role: matched.role,
      username: matched.username,
      token: `${matched.username}:${password}`,
    };
  }

  const res = await postToAppsScript<{
    success: true;
    role: MemberRole;
    username: string;
  }>('verifyAuth', '', { username: cleanUser, password });

  return {
    role: res.role,
    username: res.username || cleanUser,
    token: `${res.username || cleanUser}:${password}`,
  };
}

export async function fetchAllData(
  token: string
): Promise<{ role: MemberRole; username?: string; data: AppData }> {
  if (IS_MOCK_MODE) {
    await sleep(300);
    const [uname, pwd] = token.split(':');
    const matched = MOCK_USERS.find(
      (u) =>
        u.username.toLowerCase() === (uname || '').toLowerCase() &&
        u.password === pwd
    );
    const role: MemberRole = matched?.role || 'Viewer';
    return { role, username: matched?.username || uname, data: cloneMockData() };
  }

  const url = `${API_URL}?action=getData&token=${encodeURIComponent(token)}`;
  const response = await fetch(url, { method: 'GET' });
  if (!response.ok) {
    throw new Error(`Network error (${response.status})`);
  }
  const res = await response.json();
  if (!res.success) {
    throw new Error(res.error || 'Failed to load data');
  }
  return { role: res.role, username: res.username, data: res.data };
}

export async function addTransaction(
  token: string,
  input: TransactionInput
): Promise<Transaction> {
  if (IS_MOCK_MODE) {
    await sleep(450);
    const now = new Date().toISOString();
    const [s1, s2, s3] =
      input.splitMode === 'Equal'
        ? computeEqualSplit(input.totalAmount)
        : [input.shareM1, input.shareM2, input.shareM3];

    const created: Transaction = {
      ID: `TX-MOCK-${Math.floor(100 + Math.random() * 900)}`,
      Date: input.date,
      Title: input.title,
      Category: input.category,
      Type: input.type,
      TotalAmount: input.totalAmount,
      PaidBy: input.paidBy,
      SplitMode: input.splitMode,
      ShareM1: s1,
      ShareM2: s2,
      ShareM3: s3,
      ReceiptURL: input.receiptFile
        ? `https://drive.google.com/file/d/mock-${Date.now()}/view`
        : input.receiptUrl || '',
      Status: 'Active',
      Notes: input.notes,
      CreatedAt: now,
      UpdatedAt: now,
    };
    mockStore.transactions = [created, ...mockStore.transactions];
    return created;
  }

  const res = await postToAppsScript<{ success: true; transaction: Transaction }>(
    'addTransaction',
    token,
    input
  );
  return res.transaction;
}

export async function updateTransaction(
  token: string,
  input: TransactionInput
): Promise<Transaction> {
  if (IS_MOCK_MODE) {
    await sleep(450);
    const idx = mockStore.transactions.findIndex((t) => t.ID === input.id);
    if (idx === -1) throw new Error('Transaction not found.');
    const existing = mockStore.transactions[idx];
    const [s1, s2, s3] =
      input.splitMode === 'Equal'
        ? computeEqualSplit(input.totalAmount)
        : [input.shareM1, input.shareM2, input.shareM3];

    const updated: Transaction = {
      ...existing,
      Date: input.date,
      Title: input.title,
      Category: input.category,
      Type: input.type,
      TotalAmount: input.totalAmount,
      PaidBy: input.paidBy,
      SplitMode: input.splitMode,
      ShareM1: s1,
      ShareM2: s2,
      ShareM3: s3,
      ReceiptURL: input.receiptFile
        ? `https://drive.google.com/file/d/mock-${Date.now()}/view`
        : input.receiptUrl ?? existing.ReceiptURL,
      Notes: input.notes,
      UpdatedAt: new Date().toISOString(),
    };
    mockStore.transactions[idx] = updated;
    return updated;
  }

  const res = await postToAppsScript<{ success: true; transaction: Transaction }>(
    'updateTransaction',
    token,
    input
  );
  return res.transaction;
}

export async function cancelTransaction(token: string, id: string): Promise<void> {
  if (IS_MOCK_MODE) {
    await sleep(350);
    mockStore.transactions = mockStore.transactions.map((t) =>
      t.ID === id
        ? { ...t, Status: 'Cancelled', UpdatedAt: new Date().toISOString() }
        : t
    );
    return;
  }

  await postToAppsScript<{ success: true; id: string }>('cancelTransaction', token, {
    id,
  });
}

export async function addSettlement(
  token: string,
  input: SettlementInput
): Promise<Settlement> {
  if (IS_MOCK_MODE) {
    await sleep(450);
    const created: Settlement = {
      ID: `STL-MOCK-${Math.floor(100 + Math.random() * 900)}`,
      Date: input.date,
      FromMember: input.fromMember,
      ToMember: input.toMember,
      Amount: input.amount,
      PaymentMode: input.paymentMode,
      ProofURL: input.proofFile
        ? `https://drive.google.com/file/d/mock-proof-${Date.now()}/view`
        : input.proofUrl || '',
      Status: 'Active',
      Notes: input.notes,
      CreatedAt: new Date().toISOString(),
    };
    mockStore.settlements = [created, ...mockStore.settlements];
    return created;
  }

  const res = await postToAppsScript<{ success: true; settlement: Settlement }>(
    'addSettlement',
    token,
    input
  );
  return res.settlement;
}

export async function cancelSettlement(token: string, id: string): Promise<void> {
  if (IS_MOCK_MODE) {
    await sleep(350);
    mockStore.settlements = mockStore.settlements.map((s) =>
      s.ID === id ? { ...s, Status: 'Cancelled' } : s
    );
    return;
  }

  await postToAppsScript<{ success: true; id: string }>('cancelSettlement', token, {
    id,
  });
}

/**
 * Converts a browser File (max 5MB) to a base64 FileUploadPayload.
 */
export function fileToUploadPayload(file: File): Promise<FileUploadPayload> {
  const MAX_BYTES = 5 * 1024 * 1024;
  if (file.size > MAX_BYTES) {
    return Promise.reject(new Error('File exceeds the 5 MB limit.'));
  }

  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      resolve({
        name: file.name,
        mimeType: file.type || 'application/octet-stream',
        base64: result,
      });
    };
    reader.onerror = () => reject(new Error('Failed to read selected file.'));
    reader.readAsDataURL(file);
  });
}
