import { create } from 'zustand';
import type { Group } from '../types';

interface GroupState {
  groups: Group[];
  setGroups: (groups: Group[]) => void;
}

export const useGroupStore = create<GroupState>((set) => ({
  groups: [],
  setGroups: (groups) => set({ groups }),
}));
