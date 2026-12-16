import { useEffect, useState } from "react";
import type { AdminDoctor } from "../lib/adminApi";
import { adminReviewDocument, adminSetDoctorStatus, displayEmail } from "../lib/adminApi";
import { ResetPassword } from "./ResetPassword";
import { DOC_TYPES, signedCredentialUrl, type DoctorDocument } from "../lib/documents";
import styles from "./Admin.module.css";

const isImage = (path: string) => /\.(jpe?g|png|webp|gif|heic)$/i.test(path);

function DocCard({
  label,
  required,
  doc,
  busy,
  onReview,
  onZoom,
}: {
  label: string;
  required: boolean;
  doc?: DoctorDocument;
  busy: boolean;
  onReview: (doc: DoctorDocument, status: "approved" | "rejected") => void;
  onZoom: (url: string) => void;
}) {
  const [url, setUrl] = useState<string | null>(null);

  useEffect(() => {
    if (!doc) return;
    let live = true;
    signedCredentialUrl(doc.storage_path)
      .then((u) => live && setUrl(u))
      .catch(() => live && setUrl(null));
    return () => {
      live = false;
    };
  }, [doc]);

  return (
    <div className={styles.doc}>
      {doc ? (
        <button
          type="button"
          className={styles.docThumb}
          onClick={() => url && (isImage(doc.storage_path) ? onZoom(url) : window.open(url, "_blank", "noopener"))}
          aria-label={`Open ${label}`}
        >
          {url && isImage(doc.storage_path) ? <img src={url} alt={label} /> : url ? "Open file ↗" : "Loading…"}
        </button>
      ) : (
        <div className={styles.docThumb} style={{ cursor: "default" }}>
          Not uploaded
        </div>
      )}
      <div className={styles.docInfo}>
        <div className={styles.name}>
          {label}
          {required ? "" : " (optional)"}
        </div>
        <span className={`${styles.badge} ${styles[doc ? doc.status : "missing"]}`}>
          {doc ? doc.status : required ? "missing" : "not provided"}
        </span>
        {doc?.review_note && <span className={styles.sub}>Note: {doc.review_note}</span>}
        {doc && (
          <div className={styles.docActions}>
            <button
              type="button"
              className={`${styles.btn} ${styles.btnOk}`}
              disabled={busy || doc.status === "approved"}
              onClick={() => onReview(doc, "approved")}
            >
              Accept
            </button>
            <button
              type="button"
              className={`${styles.btn} ${styles.btnBad}`}
              disabled={busy || doc.status === "rejected"}
              onClick={() => onReview(doc, "rejected")}
            >
              Reject
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

export function DoctorReview({
  doctor,
  onClose,
  onChanged,
}: {
  doctor: AdminDoctor;
  onClose: () => void;
  onChanged: () => Promise<void>;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [reason, setReason] = useState(doctor.rejection_reason ?? "");
  const [zoom, setZoom] = useState<string | null>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      if (zoom) setZoom(null);
      else onClose();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [zoom, onClose]);

  const byType = new Map(doctor.documents.map((d) => [d.doc_type, d]));
  const requiredNotApproved = DOC_TYPES.filter(
    (t) => t.required && byType.get(t.type)?.status !== "approved"
  );

  const run = async (fn: () => Promise<void>) => {
    setBusy(true);
    setError(null);
    try {
      await fn();
      await onChanged();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong");
    } finally {
      setBusy(false);
    }
  };

  const reviewDoc = (doc: DoctorDocument, status: "approved" | "rejected") =>
    run(async () => {
      let note: string | undefined;
      if (status === "rejected") {
        const answer = window.prompt("Why is this document rejected? The doctor will see this.");
        if (answer === null) return;
        note = answer;
      }
      await adminReviewDocument(doc.id, status, note);
    });

  return (
    <>
      <div className={styles.backdrop} onClick={onClose} role="presentation" />
      <aside className={styles.drawer} role="dialog" aria-modal="true" aria-labelledby="review-title">
        <div className={styles.drawerHead}>
          <div>
            <h2 id="review-title">{doctor.full_name ?? "Unnamed doctor"}</h2>
            <span className={styles.sub}>
              {doctor.specialty ?? "No specialty"} · signed up {new Date(doctor.created_at).toLocaleDateString()}
            </span>{" "}
            <span className={`${styles.badge} ${styles[doctor.verification_status]}`}>
              {doctor.verification_status}
            </span>
          </div>
          <button type="button" className={styles.close} onClick={onClose} aria-label="Close">
            ×
          </button>
        </div>

        <div className={styles.drawerBody}>
          {error && <div className={styles.error}>{error}</div>}

          <section className={styles.section}>
            <h3>Contact</h3>
            <dl className={styles.facts}>
              <div>
                <dt>Email</dt>
                <dd>{displayEmail(doctor.email)}</dd>
              </div>
              <div>
                <dt>Phone</dt>
                <dd>{doctor.phone ?? "—"}</dd>
              </div>
              <div>
                <dt>Patients / appointments</dt>
                <dd>
                  {doctor.patients} / {doctor.appointments}
                </dd>
              </div>
              <div>
                <dt>Last review</dt>
                <dd>{doctor.reviewed_at ? new Date(doctor.reviewed_at).toLocaleString() : "Never"}</dd>
              </div>
            </dl>
          </section>

          <ResetPassword key={doctor.user_id} userId={doctor.user_id} />

          <section className={styles.section}>
            <h3>Documents</h3>
            <div className={styles.docs}>
              {DOC_TYPES.map((t) => (
                <DocCard
                  key={t.type}
                  label={t.label}
                  required={t.required}
                  doc={byType.get(t.type)}
                  busy={busy}
                  onReview={reviewDoc}
                  onZoom={setZoom}
                />
              ))}
            </div>
          </section>

          <section className={styles.section}>
            <h3>Clinics ({doctor.clinics.length})</h3>
            {doctor.clinics.length === 0 ? (
              <p className={styles.sub}>No clinics added yet.</p>
            ) : (
              <ul style={{ listStyle: "none", display: "grid", gap: 8, fontSize: 14 }}>
                {doctor.clinics.map((c, i) => (
                  <li key={i}>
                    <span className={styles.name}>{c.name}</span> — {c.area}
                    {c.address ? `, ${c.address}` : ""}{" "}
                    {c.maps_url && (
                      <a href={c.maps_url} target="_blank" rel="noopener noreferrer">
                        Map ↗
                      </a>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        <div className={styles.decision}>
          <textarea
            className={styles.reason}
            rows={2}
            placeholder="Reason for rejection (required to reject, shown to the doctor)"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
          />
          <div className={styles.decisionRow}>
            <span className={styles.hint}>
              {requiredNotApproved.length > 0
                ? `Accept ${requiredNotApproved.map((t) => t.label.split(" (")[0]).join(", ")} before approving.`
                : "All required documents accepted."}
            </span>
            {doctor.verification_status !== "pending" && (
              <button
                type="button"
                className={styles.btn}
                disabled={busy}
                onClick={() => run(() => adminSetDoctorStatus(doctor.id, "pending"))}
              >
                Move back to pending
              </button>
            )}
            <button
              type="button"
              className={`${styles.btn} ${styles.btnBad}`}
              disabled={busy || !reason.trim() || doctor.verification_status === "rejected"}
              onClick={() => run(() => adminSetDoctorStatus(doctor.id, "rejected", reason))}
            >
              Reject doctor
            </button>
            <button
              type="button"
              className={`${styles.btn} ${styles.btnOk}`}
              disabled={busy || requiredNotApproved.length > 0 || doctor.verification_status === "approved"}
              onClick={() => run(() => adminSetDoctorStatus(doctor.id, "approved"))}
            >
              Approve doctor
            </button>
          </div>
        </div>
      </aside>
      {zoom && (
        <div className={styles.lightbox} onClick={() => setZoom(null)} role="presentation">
          <img src={zoom} alt="Document preview" />
        </div>
      )}
    </>
  );
}
