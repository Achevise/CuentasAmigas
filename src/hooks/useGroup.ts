import { useEffect, useState } from 'react';
import {
  collection,
  doc,
  onSnapshot,
  query,
  where,
  addDoc,
  updateDoc,
  deleteDoc,
  getDocs,
  serverTimestamp,
  Timestamp,
} from 'firebase/firestore';
import { db } from '../lib/firebase';
import { useAuthStore } from '../store/authStore';
import { useGroupStore } from '../store/groupStore';
import type { Group } from '../types';
import { generateGroupCode } from '../lib/groupCode';

function toGroup(id: string, data: Record<string, unknown>): Group {
  return {
    id,
    name: data.name as string,
    code: data.code as string,
    currency: (data.currency as string) ?? 'EUR',
    createdBy: data.createdBy as string,
    createdAt: (data.createdAt as Timestamp)?.toMillis() ?? Date.now(),
  };
}

/**
 * Subscribe to all groups the current user belongs to.
 */
export function useMyGroups() {
  const uid = useAuthStore((s) => s.uid);
  const { groups, setGroups } = useGroupStore();
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!uid) return;

    const q = query(collection(db, 'groups'), where('members', 'array-contains', uid));
    const unsub = onSnapshot(q, (snap) => {
      const data = snap.docs.map((d) => toGroup(d.id, d.data() as Record<string, unknown>));
      setGroups(data);
      setLoading(false);
    });

    return unsub;
  }, [uid]);

  return { groups, loading };
}

/**
 * Subscribe to a single group.
 */
export function useGroup(groupId: string) {
  const [group, setGroup] = useState<Group | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!groupId) return;
    const unsub = onSnapshot(doc(db, 'groups', groupId), (snap) => {
      if (snap.exists()) {
        setGroup(toGroup(snap.id, snap.data() as Record<string, unknown>));
      }
      setLoading(false);
    });
    return unsub;
  }, [groupId]);

  return { group, loading };
}

/**
 * Create a new group and add the creator as first member.
 */
export async function createGroup(name: string, currency: string, uid: string): Promise<string> {
  let code = generateGroupCode();

  // Ensure uniqueness
  for (let attempts = 0; attempts < 5; attempts++) {
    const existing = await getDocs(query(collection(db, 'groups'), where('code', '==', code)));
    if (existing.empty) break;
    code = generateGroupCode();
  }

  const ref = await addDoc(collection(db, 'groups'), {
    name,
    code,
    currency,
    createdBy: uid,
    members: [uid],
    createdAt: serverTimestamp(),
  });

  return ref.id;
}

/**
 * Join a group by its 6-char code. Returns the groupId or null if not found.
 */
export async function joinGroupByCode(code: string, uid: string): Promise<string | null> {
  const q = query(collection(db, 'groups'), where('code', '==', code.toUpperCase()));
  const snap = await getDocs(q);

  if (snap.empty) return null;

  const groupDoc = snap.docs[0];
  const members: string[] = groupDoc.data().members ?? [];

  if (!members.includes(uid)) {
    await updateDoc(groupDoc.ref, { members: [...members, uid] });
  }

  return groupDoc.id;
}

export async function deleteGroup(groupId: string): Promise<void> {
  await deleteDoc(doc(db, 'groups', groupId));
}
