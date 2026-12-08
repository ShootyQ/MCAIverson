import { getApp, getApps, initializeApp } from "firebase/app";

// Firebase web configuration is public client metadata. Access to student data
// must be enforced by Firebase Authentication and Firestore Security Rules.
const firebaseConfig = {
  apiKey: "AIzaSyBpmsHSoa9MAJ7Y15fd-CrJXNTOCmav3_c",
  authDomain: "mcaiverson.firebaseapp.com",
  projectId: "mcaiverson",
  storageBucket: "mcaiverson.firebasestorage.app",
  messagingSenderId: "630202021368",
  appId: "1:630202021368:web:6ed99dd84f28470d18520d",
  measurementId: "G-Y5Y12TE7HN",
};

export const firebaseApp = getApps().length
  ? getApp()
  : initializeApp(firebaseConfig);

// Load services when the authenticated experience needs them. The public demo
// does not create accounts, connect to Firestore, or upload local demo progress.
export async function getClassroomAuth() {
  const { getAuth } = await import("firebase/auth");
  return getAuth(firebaseApp);
}

export async function getClassroomDatabase() {
  const { getFirestore } = await import("firebase/firestore");
  return getFirestore(firebaseApp);
}

// Analytics is intentionally not initialized for the classroom demo.
