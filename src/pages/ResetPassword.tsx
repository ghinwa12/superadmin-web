import { useState } from "react";
import { adminResetDoctorPassword } from "../lib/adminApi";
import styles from "./Admin.module.css";

function suggestPassword() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789";
  const bytes = crypto.getRandomValues(new Uint8Array(10));
  return Array.from(bytes, (b) => chars[b % chars.length]).join("");
}

/** Sets a new password the admin can pass on to the doctor (by phone or WhatsApp). */
export function ResetPassword({ userId }: { userId: string }) {
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  const submit = async () => {
    setBusy(true);
    setMessage(null);
    try {
      await adminResetDoctorPassword(userId, password);
      setMessage({ ok: true, text: `Password changed. Send it to the doctor: ${password}` });
    } catch (e) {
      setMessage({ ok: false, text: e instanceof Error ? e.message : "Could not reset the password" });
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className={styles.section}>
      <h3>Reset password</h3>
      <p className={styles.hint}>For a doctor who forgot their password. Their old password stops working.</p>
      <div className={styles.priceRow}>
        <input
          className={styles.search}
          aria-label="New password"
          placeholder="New password (8+ characters)"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        <button type="button" className={styles.btn} onClick={() => setPassword(suggestPassword())}>
          Suggest
        </button>
        <button
          type="button"
          className={`${styles.btn} ${styles.btnOk}`}
          disabled={busy || password.length < 8}
          onClick={() => void submit()}
        >
          Set password
        </button>
      </div>
      {message && (
        <div className={message.ok ? styles.notice : styles.error} role="status">
          {message.text}
        </div>
      )}
    </section>
  );
}
