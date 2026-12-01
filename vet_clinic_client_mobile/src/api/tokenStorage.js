import * as SecureStore from 'expo-secure-store';

const AUTH_TOKEN_KEY = 'vetrix.auth.token';
const biometricOptions = {
  keychainService: 'vetrix.biometric.session',
  requireAuthentication: true,
  authenticationPrompt: 'Unlock Vetrix',
};

export function supportsBiometricUnlock() {
  return SecureStore.canUseBiometricAuthentication?.() === true;
}

export async function getStoredToken() {
  const existing = await SecureStore.getItemAsync(AUTH_TOKEN_KEY);
  return existing ?? SecureStore.getItemAsync(AUTH_TOKEN_KEY, biometricOptions);
}

// Serialize storage changes so a sign-out waits for any in-flight biometric prompt.
let pending = Promise.resolve();
function serialize(operation) {
  const result = pending.then(operation);
  pending = result.catch(() => {});
  return result;
}

export async function isBiometricUnlockEnabled() {
  await pending;
  return (await SecureStore.getItemAsync(AUTH_TOKEN_KEY)) === null;
}

export function changeBiometricUnlock(enabled) {
  return serialize(async () => {
    const source = enabled ? {} : biometricOptions;
    const destination = enabled ? biometricOptions : {};
    const token = await SecureStore.getItemAsync(AUTH_TOKEN_KEY, source);
    if (!token) throw new Error('Session unavailable');
    await SecureStore.setItemAsync(AUTH_TOKEN_KEY, token, destination);
    try {
      await SecureStore.deleteItemAsync(AUTH_TOKEN_KEY, source);
    } catch (error) {
      await SecureStore.deleteItemAsync(AUTH_TOKEN_KEY, destination);
      throw error;
    }
  });
}

export function setStoredToken(token) {
  return serialize(async () => {
    await SecureStore.deleteItemAsync(AUTH_TOKEN_KEY, biometricOptions);
    await SecureStore.setItemAsync(AUTH_TOKEN_KEY, token);
  });
}

export function clearStoredToken() {
  return serialize(async () => {
    await SecureStore.deleteItemAsync(AUTH_TOKEN_KEY);
    await SecureStore.deleteItemAsync(AUTH_TOKEN_KEY, biometricOptions);
  });
}
