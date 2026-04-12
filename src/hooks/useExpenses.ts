import { useEffect, useState } from 'react';
import {
  collection,
  onSnapshot,
  addDoc,
  updateDoc,
  deleteDoc,
  doc,
  serverTimestamp,
  Timestamp,
  query,
  orderBy,
} from 'firebase/firestore';
import { db } from '../lib/firebase';
import type { Expense } from '../types';

function toExpense(id: string, groupId: string, data: Record<string, unknown>): Expense {
  return {
    id,
    groupId,
    description: data.description as string,
    amount: data.amount as number,
    paidBy: data.paidBy as string,
    date: (data.date as Timestamp)?.toMillis() ?? Date.now(),
    category: (data.category as string) ?? 'otros',
    receiptText: data.receiptText as string | undefined,
    createdAt: (data.createdAt as Timestamp)?.toMillis() ?? Date.now(),
    createdBy: data.createdBy as string,
  };
}

export function useExpenses(groupId: string) {
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!groupId) return;

    const q = query(
      collection(db, 'groups', groupId, 'expenses'),
      orderBy('date', 'desc'),
    );

    const unsub = onSnapshot(
      q,
      (snap) => {
        const data = snap.docs.map((d) =>
          toExpense(d.id, groupId, d.data() as Record<string, unknown>),
        );
        setExpenses(data);
        setLoading(false);
      },
      (error) => {
        console.error('[useExpenses] onSnapshot error:', error);
        setLoading(false);
      },
    );

    return unsub;
  }, [groupId]);

  return { expenses, loading };
}

export async function addExpense(
  groupId: string,
  uid: string,
  data: {
    description: string;
    amount: number;
    paidBy: string;
    date: number;
    category: string;
    receiptText?: string;
  },
): Promise<void> {
  await addDoc(collection(db, 'groups', groupId, 'expenses'), {
    ...data,
    date: new Date(data.date),
    createdAt: serverTimestamp(),
    createdBy: uid,
  });
}

export async function updateExpense(
  groupId: string,
  expenseId: string,
  data: Partial<Pick<Expense, 'description' | 'amount' | 'paidBy' | 'category'>>,
): Promise<void> {
  await updateDoc(doc(db, 'groups', groupId, 'expenses', expenseId), data);
}

export async function deleteExpense(groupId: string, expenseId: string): Promise<void> {
  await deleteDoc(doc(db, 'groups', groupId, 'expenses', expenseId));
}
