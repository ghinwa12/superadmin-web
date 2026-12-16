import { useCallback, useEffect, useMemo, useState } from "react";
import { useOutletContext } from "react-router-dom";
import { adminListDoctors, type AdminDoctor } from "../lib/adminApi";
import { DOC_TYPES } from "../lib/documents";
import { DoctorReview } from "./DoctorReview";
import styles from "./Admin.module.css";

type Filter = "pending" | "approved" | "rejected" | "all";

export default function AdminDoctors({ queue = false }: { queue?: boolean }) {
  const { onPendingChange } = useOutletContext<{ onPendingChange: (n: number) => void }>();
  const [doctors, setDoctors] = useState<AdminDoctor[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<Filter>(queue ? "pending" : "all");
  const [query, setQuery] = useState("");
  const [openId, setOpenId] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const rows = await adminListDoctors();
      setDoctors(rows);
      onPendingChange(rows.filter((d) => d.verification_status === "pending").length);
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load doctors");
    } finally {
      setLoading(false);
    }
  }, [onPendingChange]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => setFilter(queue ? "pending" : "all"), [queue]);

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return doctors
      .filter((d) => filter === "all" || d.verification_status === filter)
      .filter(
        (d) =>
          !q ||
          [d.full_name, d.email, d.phone, d.specialty].some((v) => v?.toLowerCase().includes(q))
      )
      .sort((a, b) =>
        queue ? a.created_at.localeCompare(b.created_at) : b.created_at.localeCompare(a.created_at)
      );
  }, [doctors, filter, query, queue]);

  const counts = (f: Filter) =>
    f === "all" ? doctors.length : doctors.filter((d) => d.verification_status === f).length;

  const open = doctors.find((d) => d.id === openId) ?? null;
  const required = DOC_TYPES.filter((t) => t.required);

  return (
    <>
      <div className={styles.pageHead}>
        <div>
          <h1>{queue ? "Verification queue" : "All doctors"}</h1>
          <p>
            {queue
              ? "Oldest requests first. Open a doctor to check their documents."
              : "Every registered doctor and their verification status."}
          </p>
        </div>
      </div>
      {error && <div className={styles.error}>{error}</div>}
      <div className={styles.panel}>
        <div className={styles.panelHead}>
          <div className={styles.tabs} role="tablist">
            {(["pending", "approved", "rejected", "all"] as Filter[]).map((f) => (
              <button
                key={f}
                type="button"
                role="tab"
                aria-selected={filter === f}
                className={`${styles.tab} ${filter === f ? styles.tabActive : ""}`}
                onClick={() => setFilter(f)}
              >
                {f[0].toUpperCase() + f.slice(1)} ({counts(f)})
              </button>
            ))}
          </div>
          <input
            className={styles.search}
            type="search"
            placeholder="Search name, email, phone, specialty"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label="Search doctors"
          />
        </div>
        {loading ? (
          <div className={styles.empty}>Loading…</div>
        ) : shown.length === 0 ? (
          <div className={styles.empty}>
            {filter === "pending" ? "No doctors are waiting for review." : "No doctors match."}
          </div>
        ) : (
          <table className={styles.table}>
            <thead>
              <tr>
                <th>Doctor</th>
                <th>Specialty</th>
                <th>Required documents</th>
                <th>Clinics</th>
                <th>Signed up</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {shown.map((d) => {
                const accepted = required.filter(
                  (t) => d.documents.find((x) => x.doc_type === t.type)?.status === "approved"
                ).length;
                const uploaded = required.filter((t) =>
                  d.documents.some((x) => x.doc_type === t.type)
                ).length;
                return (
                  <tr
                    key={d.id}
                    onClick={() => setOpenId(d.id)}
                    tabIndex={0}
                    onKeyDown={(e) => e.key === "Enter" && setOpenId(d.id)}
                  >
                    <td>
                      <div className={styles.name}>{d.full_name ?? "—"}</div>
                      <div className={styles.sub}>{d.email?.endsWith("@phone.doclab.app") ? d.phone : d.email}</div>
                    </td>
                    <td>{d.specialty ?? "—"}</td>
                    <td>
                      {uploaded}/{required.length} uploaded
                      <div className={styles.sub}>{accepted} accepted</div>
                    </td>
                    <td>{d.clinics.length}</td>
                    <td>{new Date(d.created_at).toLocaleDateString()}</td>
                    <td>
                      <span className={`${styles.badge} ${styles[d.verification_status]}`}>
                        {d.verification_status}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
      {open && <DoctorReview doctor={open} onClose={() => setOpenId(null)} onChanged={load} />}
    </>
  );
}
