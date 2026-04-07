export interface Group {
  id: string;
  name: string;
  code: string;
  currency: string;
  createdBy: string;
  createdAt: number;
}

export interface Participant {
  id: string;
  groupId: string;
  name: string;
  days: number;
  factor: number;
  color: string;
  userId: string | null;
  createdAt: number;
}

export interface Expense {
  id: string;
  groupId: string;
  description: string;
  amount: number; // in cents to avoid floating point
  paidBy: string; // participantId
  date: number; // timestamp
  category: string;
  receiptText?: string;
  createdAt: number;
  createdBy: string;
}

export interface ParticipantSummary {
  participant: Participant;
  totalPaid: number;
  totalShare: number;
  balance: number; // positive = owed money, negative = owes money
}

export interface Settlement {
  id: string;
  from: string; // participantId
  to: string; // participantId
  amount: number;
  locked: boolean; // user has manually assigned destination
}

export const PARTICIPANT_COLORS = [
  '#4F46E5', '#7C3AED', '#EC4899', '#EF4444',
  '#F59E0B', '#10B981', '#06B6D4', '#8B5CF6',
];

export const EXPENSE_CATEGORIES = [
  'comida', 'transporte', 'alojamiento', 'ocio', 'compras', 'otros',
];
