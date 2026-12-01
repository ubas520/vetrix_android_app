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

export async function setStoredToken(token, biometricUnlock) {
  await clearStoredToken();
  await SecureStore.setItemAsync(AUTH_TOKEN_KEY, token, biometricUnlock ? biometricOptions : {});
}

export async function clearStoredToken() {
  await SecureStore.deleteItemAsync(AUTH_TOKEN_KEY);
  await SecureStore.deleteItemAsync(AUTH_TOKEN_KEY, biometricOptions);
}
