// Genera un ID único de dispositivo sin necesitar Firebase Auth.
// Se mantiene en memoria durante la sesión.

function generateId(): string {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

// Singleton en memoria
let _deviceId: string | null = null;

export function getDeviceId(): string {
  if (!_deviceId) {
    _deviceId = generateId();
  }
  return _deviceId;
}
