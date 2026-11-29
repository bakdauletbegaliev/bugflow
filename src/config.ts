const env = import.meta.env;
export const useEmulators = env.VITE_USE_EMULATORS === "true";
const settings = {
  apiKey: env.VITE_FIREBASE_API_KEY as string | undefined,
  authDomain: env.VITE_FIREBASE_AUTH_DOMAIN as string | undefined,
  projectId: env.VITE_FIREBASE_PROJECT_ID as string | undefined,
  appId: env.VITE_FIREBASE_APP_ID as string | undefined,
};
export const partialConfig =
  !useEmulators &&
  Object.values(settings).some(Boolean) &&
  !Object.values(settings).every(Boolean);
export const cloudAvailable =
  useEmulators || Object.values(settings).every(Boolean);
export const firebaseConfig = useEmulators
  ? {
      apiKey: "demo-key",
      authDomain: "demo-bugflow.firebaseapp.com",
      projectId: "demo-bugflow",
      appId: "demo-app",
    }
  : settings;
