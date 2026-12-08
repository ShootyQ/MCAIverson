import {
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  setPersistence,
  browserSessionPersistence,
  signInWithPopup,
  signOut,
} from "firebase/auth";
import { firebaseApp } from "./firebase";
import type { TeacherIdentity } from "./teacherPolicy";

const auth = getAuth(firebaseApp);
const provider = new GoogleAuthProvider();
provider.setCustomParameters({ prompt: "select_account" });

export function observeTeacherAuth(
  onUser: (user: TeacherIdentity | null) => void,
  onError: (error: unknown) => void,
): () => void {
  let cancelled = false;
  let unsubscribe = () => {};
  // Shared classroom computers should not retain a teacher session after the
  // browser session ends. Wait for this before enabling the sign-in button.
  setPersistence(auth, browserSessionPersistence)
    .then(() => {
      if (cancelled) return;
      unsubscribe = onAuthStateChanged(
        auth,
        (user) =>
          onUser(
            user
              ? {
                  email: user.email,
                  emailVerified: user.emailVerified,
                  providers: user.providerData.map((p) => p.providerId),
                }
              : null,
          ),
        onError,
      );
    })
    .catch((error) => {
      if (!cancelled) onError(error);
    });
  return () => {
    cancelled = true;
    unsubscribe();
  };
}

export function signInTeacher() {
  return signInWithPopup(auth, provider);
}
export function signOutTeacher() {
  return signOut(auth);
}

export function authErrorMessage(error: unknown): string {
  const code =
    typeof error === "object" && error !== null && "code" in error
      ? error.code
      : "";
  switch (code) {
    case "auth/popup-closed-by-user":
    case "auth/cancelled-popup-request":
      return "Sign-in was cancelled. You can try again when you’re ready.";
    case "auth/popup-blocked":
      return "Your browser blocked the sign-in window. Allow pop-ups for this site and try again.";
    case "auth/unauthorized-domain":
      return "This website’s domain needs to be added to Firebase Authentication’s authorized domains. Please use the published classroom site.";
    case "auth/operation-not-allowed":
      return "Google sign-in needs to be enabled in Firebase Authentication.";
    case "auth/network-request-failed":
      return "We couldn’t reach Google sign-in. Check your connection and try again.";
    default:
      return "We couldn’t complete sign-in. Please try again.";
  }
}
