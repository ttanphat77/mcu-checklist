// Firebase web config for this app's project. These values only identify the project
// and are meant to ship in client code; Firestore security rules protect the data.
// Leave apiKey empty to run without accounts (progress then stays in the browser only).
export const FIREBASE_CONFIG = {
  apiKey: "AIzaSyAVLo26g39Cr7zNV6Ntum8GZ1gEvbxeO9c",
  projectId: "mcu-checklist-app",
  appId: "1:777551248902:web:e0d68268a2f893d97c8d87",
  messagingSenderId: "777551248902",
  storageBucket: "mcu-checklist-app.firebasestorage.app",
};

export const firebaseEnabled = Boolean(FIREBASE_CONFIG.apiKey && FIREBASE_CONFIG.projectId);

/**
 * Google sign-in runs through the auth handler at `authDomain`. Keep the default
 * firebaseapp.com domain: the Google OAuth client that Firebase created only allows
 * redirects to https://<project>.firebaseapp.com/__/auth/handler, so any other host
 * fails with "redirect_uri_mismatch". The popup flow works with it in every browser.
 */
const authDomain = `${FIREBASE_CONFIG.projectId}.firebaseapp.com`;

async function load() {
  const [appMod, authMod, fsMod] = await Promise.all([
    import("firebase/app"),
    import("firebase/auth"),
    import("firebase/firestore"),
  ]);
  const app = appMod.getApps()[0] ?? appMod.initializeApp({ ...FIREBASE_CONFIG, authDomain });
  const auth = authMod.getAuth(app);
  // Notes and episode lists are optional fields; drop undefined values instead of failing the write.
  const db = fsMod.initializeFirestore(app, { ignoreUndefinedProperties: true });
  return { auth, db, authMod, fsMod };
}

export type Fb = Awaited<ReturnType<typeof load>>;

let pending: Promise<Fb> | null = null;
/** Loads the Firebase SDK on first use and returns the same instances afterwards. */
export function loadFirebase(): Promise<Fb> {
  pending ??= load().catch((e) => {
    pending = null; // let the next call retry, for example after the network comes back
    throw e;
  });
  return pending;
}
