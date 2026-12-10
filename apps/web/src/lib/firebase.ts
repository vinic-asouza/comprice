import { getApps, initializeApp } from "firebase/app";
import { connectAuthEmulator, getAuth } from "firebase/auth";
import { initializeAppCheck, ReCaptchaV3Provider } from "firebase/app-check";

const useEmulators = process.env.NEXT_PUBLIC_USE_FIREBASE_EMULATORS === "true";

const app =
  getApps()[0] ??
  initializeApp({
    apiKey: "demo-api-key",
    authDomain: "demo-comprice.firebaseapp.com",
    projectId: "demo-comprice",
  });

export const auth = getAuth(app);

if (useEmulators) {
  connectAuthEmulator(auth, "http://127.0.0.1:9099", { disableWarnings: true });
}

export function prepareLocalAppCheck() {
  if (!useEmulators || typeof window === "undefined") {
    return;
  }

  const localWindow = window as Window & { FIREBASE_APPCHECK_DEBUG_TOKEN?: boolean };
  localWindow.FIREBASE_APPCHECK_DEBUG_TOKEN = true;
  initializeAppCheck(app, {
    provider: new ReCaptchaV3Provider("local-development"),
    isTokenAutoRefreshEnabled: false,
  });
}
