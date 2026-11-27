import { getApp, getApps, initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";
import { getAuth, initializeAuth, type Auth } from "firebase/auth";
// @ts-ignore - exported by the React Native build of firebase/auth
import { getReactNativePersistence } from "firebase/auth";
import AsyncStorage from "@react-native-async-storage/async-storage";

// Values come from the .env file (see .env.example).
// Each one must be written out in full: Expo only replaces
// process.env.EXPO_PUBLIC_NAME when the name is spelled exactly like this.
const firebaseConfig = {
  apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID,
};

if (!firebaseConfig.apiKey || !firebaseConfig.projectId) {
  throw new Error(
    "Firebase config is missing. Copy .env.example to .env, fill it in, and restart Expo with: npx expo start --tunnel -c",
  );
}

const app = getApps().length ? getApp() : initializeApp(firebaseConfig);

let auth: Auth;

try {
  // First load: keep the login saved on the phone.
  auth = initializeAuth(app, {
    persistence: getReactNativePersistence(AsyncStorage),
  });
} catch {
  // Auth was already initialised (fast refresh), or persistence is
  // unavailable in this build: fall back to the existing instance.
  auth = getAuth(app);
}

const db = getFirestore(app);

export { app, auth, db };