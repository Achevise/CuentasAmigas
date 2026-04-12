import { getDeviceId } from '../lib/deviceId';

// Exporta el deviceId directamente, sin Zustand ni Firebase Auth
export function useAuthStore() {
  return { uid: getDeviceId() };
}
