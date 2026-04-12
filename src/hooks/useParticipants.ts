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
import type { Participant } from '../types';
import { PARTICIPANT_COLORS } from '../types';

function toParticipant(id: string, groupId: string, data: Record<string, unknown>): Participant {
  return {
    id,
    groupId,
    name: data.name as string,
    days: (data.days as number) ?? 1,
    factor: (data.factor as number) ?? 1,
    color: (data.color as string) ?? PARTICIPANT_COLORS[0],
    userId: (data.userId as string | null) ?? null,
    createdAt: (data.createdAt as Timestamp)?.toMillis() ?? Date.now(),
  };
}

export function useParticipants(groupId: string) {
  const [participants, setParticipants] = useState<Participant[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!groupId) return;

    const q = query(
      collection(db, 'groups', groupId, 'participants'),
      orderBy('createdAt', 'asc'),
    );

    const unsub = onSnapshot(
      q,
      (snap) => {
        const data = snap.docs.map((d) =>
          toParticipant(d.id, groupId, d.data() as Record<string, unknown>),
        );
        setParticipants(data);
        setLoading(false);
      },
      (error) => {
        console.error('[useParticipants] onSnapshot error:', error);
        setLoading(false);
      },
    );

    return unsub;
  }, [groupId]);

  return { participants, loading };
}

export async function addParticipant(
  groupId: string,
  name: string,
  days: number,
  factor: number,
  colorIndex: number,
): Promise<string> {
  const ref = await addDoc(collection(db, 'groups', groupId, 'participants'), {
    name,
    days,
    factor,
    color: PARTICIPANT_COLORS[colorIndex % PARTICIPANT_COLORS.length],
    userId: null,
    createdAt: serverTimestamp(),
  });
  return ref.id;
}

export async function updateParticipant(
  groupId: string,
  participantId: string,
  data: Partial<Pick<Participant, 'name' | 'days' | 'factor'>>,
): Promise<void> {
  await updateDoc(doc(db, 'groups', groupId, 'participants', participantId), data);
}

export async function deleteParticipant(groupId: string, participantId: string): Promise<void> {
  await deleteDoc(doc(db, 'groups', groupId, 'participants', participantId));
}
