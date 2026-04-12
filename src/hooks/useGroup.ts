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
  arrayUnion,
} from 'firebase/firestore';
import { db } from '../lib/firebase';
import { getDeviceId } from '../lib/deviceId';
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

export function useMyGroups() {
  const uid = getDeviceId();
  const { groups, setGroups } = useGroupStore();
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const q = query(collection(db, 'groups'), where('members', 'array-contains', uid));
    const unsub = onSnapshot(
      q,
      (snap) => {
        const data = snap.docs.map((d) => toGroup(d.id, d.data() as Record<string, unknown>));
        setGroups(data);
        setLoading(false);
      },
      (error) => {
        console.error('[useMyGroups] onSnapshot error:', error);
        setLoading(false);
      },
    );
    return unsub;
  }, [uid]);

  return { groups, loading };
}

export function useGroup(groupId: string) {
  const [group, setGroup] = useState<Group | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!groupId) return;
    const unsub = onSnapshot(
      doc(db, 'groups', groupId),
      (snap) => {
        if (snap.exists()) {
          setGroup(toGroup(snap.id, snap.data() as Record<string, unknown>));
        }
        setLoading(false);
      },
      (error) => {
        console.error('[useGroup] onSnapshot error:', error);
        setLoading(false);
      },
    );
    return unsub;
  }, [groupId]);

  return { group, loading };
}

export async function createGroup(name: string, currency: string, uid: string): Promise<string> {
  console.log('[createGroup] start, uid:', uid);
  let code = generateGroupCode();

  for (let attempts = 0; attempts < 5; attempts++) {
    console.log('[createGroup] checking code uniqueness, attempt', attempts);
    const existing = await getDocs(query(collection(db, 'groups'), where('code', '==', code)));
    if (existing.empty) break;
    code = generateGroupCode();
  }

  console.log('[createGroup] writing group to Firestore...');
  const ref = await addDoc(collection(db, 'groups'), {
    name,
    code,
    currency,
    createdBy: uid,
    members: [uid],
    createdAt: serverTimestamp(),
  });

  console.log('[createGroup] success, id:', ref.id);
  return ref.id;
}

export async function joinGroupByCode(code: string, uid: string): Promise<string | null> {
  const q = query(collection(db, 'groups'), where('code', '==', code.toUpperCase()));
  const snap = await getDocs(q);

  if (snap.empty) return null;

  const groupDoc = snap.docs[0];
  await updateDoc(groupDoc.ref, { members: arrayUnion(uid) });

  return groupDoc.id;
}

export async function deleteGroup(groupId: string): Promise<void> {
  await deleteDoc(doc(db, 'groups', groupId));
}
