import { getApps, initializeApp } from "firebase/app";
import { connectAuthEmulator, getAuth } from "firebase/auth";
import { initializeAppCheck, ReCaptchaV3Provider } from "firebase/app-check";
import {
  connectDataConnectEmulator,
  executeMutation,
  getDataConnect,
  mutationRef,
} from "firebase/data-connect";

const useEmulators = process.env.NEXT_PUBLIC_USE_FIREBASE_EMULATORS === "true";
const globals = globalThis as { __compriceEmulators?: boolean; __compriceAppCheck?: boolean };

const app =
  getApps()[0] ??
  initializeApp({
    apiKey: "demo-api-key",
    authDomain: "demo-comprice.firebaseapp.com",
    projectId: "demo-comprice",
  });

export const auth = getAuth(app);

const dataConnect = getDataConnect(app, {
  connector: "app",
  service: "comprice",
  location: "us-central1",
});

if (useEmulators && !globals.__compriceEmulators) {
  connectAuthEmulator(auth, "http://127.0.0.1:9099", { disableWarnings: true });
  connectDataConnectEmulator(dataConnect, "127.0.0.1", 9399);
  globals.__compriceEmulators = true;
}

export async function linkCurrentUser(displayName: string) {
  const current = auth.currentUser;
  if (!current) {
    throw new Error("sem sessão");
  }
  await current.getIdToken();
  await executeMutation(
    mutationRef(dataConnect, "EnsureCurrentUser", { displayName }),
  );
}

export function prepareLocalAppCheck() {
  if (!useEmulators || typeof window === "undefined" || globals.__compriceAppCheck) {
    return;
  }
  globals.__compriceAppCheck = true;

  const localWindow = window as Window & { FIREBASE_APPCHECK_DEBUG_TOKEN?: boolean };
  localWindow.FIREBASE_APPCHECK_DEBUG_TOKEN = true;
  initializeAppCheck(app, {
    provider: new ReCaptchaV3Provider("local-development"),
    isTokenAutoRefreshEnabled: false,
  });
}
