import { useState, type FormEvent } from "react";
import { Navigate } from "react-router-dom";
import { useAuth } from "../lib/auth";
import { supabaseConfigured } from "../lib/supabase";
import styles from "./Admin.module.css";

export function LoginPage() {
  const { signIn, session, isSuperadmin, loading } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if (!loading && session && isSuperadmin) return <Navigate to="/" replace />;

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      await signIn(email.trim(), password);
    } catch (err) {
      setError((err as { message?: string })?.message || "Login failed");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className={styles.loginPage}>
      <form className={styles.loginCard} onSubmit={onSubmit}>
        <div className={styles.loginBrand}>DocLab</div>
        <h1>Super admin sign in</h1>
        <p className={styles.sub}>Review doctor credentials and manage the platform.</p>
        {!supabaseConfigured && <div className={styles.error}>Missing Supabase settings in .env.</div>}
        {error && <div className={styles.error} role="alert">{error}</div>}
        <label className={styles.field}>
          Email
          <input type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        </label>
        <label className={styles.field}>
          Password
          <input type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required />
        </label>
        <button type="submit" className={`${styles.btn} ${styles.btnOk} ${styles.btnBlock}`} disabled={submitting || !supabaseConfigured}>
          {submitting ? "Signing in…" : "Sign in"}
        </button>
      </form>
    </div>
  );
}
