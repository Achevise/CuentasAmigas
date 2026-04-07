import type { Participant, Expense, ParticipantSummary, Settlement } from '../types';

/**
 * Calculate each participant's weight: days × factor
 */
function getWeight(p: Participant): number {
  return p.days * p.factor;
}

/**
 * Calculate summaries: what each person paid, owes, and the difference
 */
export function calculateSummaries(
  participants: Participant[],
  expenses: Expense[],
): ParticipantSummary[] {
  const totalWeight = participants.reduce((sum, p) => sum + getWeight(p), 0);

  if (totalWeight === 0 || participants.length === 0) {
    return participants.map((p) => ({
      participant: p,
      totalPaid: 0,
      totalShare: 0,
      balance: 0,
    }));
  }

  const summaries = new Map<string, ParticipantSummary>();
  for (const p of participants) {
    summaries.set(p.id, {
      participant: p,
      totalPaid: 0,
      totalShare: 0,
      balance: 0,
    });
  }

  for (const expense of expenses) {
    // Who paid
    const payer = summaries.get(expense.paidBy);
    if (payer) {
      payer.totalPaid += expense.amount;
    }

    // Distribute share proportionally
    for (const p of participants) {
      const share = Math.round(expense.amount * (getWeight(p) / totalWeight));
      const summary = summaries.get(p.id)!;
      summary.totalShare += share;
    }
  }

  // Compute balance and return
  return participants.map((p) => {
    const s = summaries.get(p.id)!;
    s.balance = s.totalPaid - s.totalShare;
    return s;
  });
}

/**
 * Minimize the number of transfers using a greedy algorithm.
 * Returns a list of settlements (who pays whom and how much).
 */
export function calculateSettlements(summaries: ParticipantSummary[]): Settlement[] {
  // Work with amounts in cents (integers)
  const creditors: Array<{ id: string; balance: number }> = [];
  const debtors: Array<{ id: string; balance: number }> = [];

  for (const s of summaries) {
    if (s.balance > 1) {
      creditors.push({ id: s.participant.id, balance: s.balance });
    } else if (s.balance < -1) {
      debtors.push({ id: s.participant.id, balance: -s.balance });
    }
  }

  // Sort descending for efficiency
  creditors.sort((a, b) => b.balance - a.balance);
  debtors.sort((a, b) => b.balance - a.balance);

  const settlements: Settlement[] = [];
  let ci = 0;
  let di = 0;

  while (ci < creditors.length && di < debtors.length) {
    const creditor = creditors[ci];
    const debtor = debtors[di];
    const amount = Math.min(creditor.balance, debtor.balance);

    if (amount > 0) {
      settlements.push({
        id: `${debtor.id}->${creditor.id}`,
        from: debtor.id,
        to: creditor.id,
        amount,
        locked: false,
      });
    }

    creditor.balance -= amount;
    debtor.balance -= amount;

    if (creditor.balance <= 1) ci++;
    if (debtor.balance <= 1) di++;
  }

  return settlements;
}

/**
 * Recalculate settlements after the user reassigns a destination.
 * Locked settlements are honoured; the rest are re-optimized.
 *
 * @param summaries     Original summaries (balances before any settlements)
 * @param settlements   Current list (some may be locked)
 */
export function recalculateWithLocked(
  summaries: ParticipantSummary[],
  settlements: Settlement[],
): Settlement[] {
  // Build residual balances after applying locked settlements
  const residual = new Map<string, number>();
  for (const s of summaries) {
    residual.set(s.participant.id, s.balance);
  }

  const lockedSettlements = settlements.filter((s) => s.locked);

  for (const ls of lockedSettlements) {
    residual.set(ls.from, (residual.get(ls.from) ?? 0) + ls.amount);
    residual.set(ls.to, (residual.get(ls.to) ?? 0) - ls.amount);
  }

  // Build fake summaries for residual calculation
  const residualSummaries: ParticipantSummary[] = summaries.map((s) => ({
    ...s,
    balance: residual.get(s.participant.id) ?? 0,
  }));

  const freeSettlements = calculateSettlements(residualSummaries);

  return [...lockedSettlements, ...freeSettlements];
}

/** Format cents as currency string */
export function formatAmount(cents: number, currency = 'EUR'): string {
  return new Intl.NumberFormat('es-ES', {
    style: 'currency',
    currency,
    minimumFractionDigits: 2,
  }).format(cents / 100);
}

/** Parse a string like "12,50" or "12.50" into cents */
export function parseToCents(value: string): number {
  const normalized = value.replace(',', '.');
  const float = parseFloat(normalized);
  if (isNaN(float)) return 0;
  return Math.round(float * 100);
}
