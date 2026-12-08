import { useEffect, useState, type ReactNode } from "react";
import { LogIn, LogOut, ShieldCheck } from "lucide-react";
import {
  observeTeacherAuth,
  signInTeacher,
  signOutTeacher,
  authErrorMessage,
} from "./teacherAuth";
import { isApprovedTeacher, type TeacherIdentity } from "./teacherPolicy";

export default function TeacherAccess({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<TeacherIdentity | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  useEffect(
    () =>
      observeTeacherAuth(
        (value) => {
          setUser(value);
          setLoading(false);
          setError("");
        },
        (failure) => {
          setError(authErrorMessage(failure));
          setLoading(false);
        },
      ),
    [],
  );

  async function act(action: () => Promise<unknown>) {
    setBusy(true);
    setError("");
    try {
      await action();
    } catch (failure) {
      setError(authErrorMessage(failure));
    } finally {
      setBusy(false);
    }
  }
  if (loading)
    return (
      <section className="page-title">
        <h1>Teacher sign-in</h1>
        <p role="status">Checking your sign-in…</p>
      </section>
    );
  const approved = isApprovedTeacher(user);
  return (
    <>
      {approved ? (
        <section className="teacher-session" aria-label="Teacher account">
          <ShieldCheck size={21} />
          <div>
            <strong>Teacher access</strong>
            <span>{user?.email}</span>
          </div>
          <button
            className="button secondary"
            disabled={busy}
            onClick={() => act(signOutTeacher)}
          >
            <LogOut size={16} /> Sign out
          </button>
        </section>
      ) : (
        <section className="page-title teacher-login">
          <div className="eyebrow">WELCOME TO THE TEACHER CLUBHOUSE</div>
          <h1>Teacher sign-in</h1>
          <p>Use your approved Google account to open the teacher dashboard.</p>
          {user ? (
            <>
              <p className="account-message">
                Signed in as <strong>{user.email ?? "a Google account"}</strong>
                .
              </p>
              <p role="status">
                This account does not have teacher access. Sign out to use an
                approved account.
              </p>
              <button
                className="button secondary"
                disabled={busy}
                onClick={() => act(signOutTeacher)}
              >
                <LogOut size={16} /> Sign out
              </button>
            </>
          ) : (
            <button
              className="button primary"
              disabled={busy}
              onClick={() => act(signInTeacher)}
            >
              <LogIn size={17} />
              {busy ? "Opening Google…" : "Sign in with Google"}
            </button>
          )}
        </section>
      )}
      {error && (
        <p className="auth-error" role="alert">
          {error}
        </p>
      )}
      {approved && children}
    </>
  );
}
