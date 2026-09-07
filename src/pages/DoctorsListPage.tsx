import { useEffect, useMemo, useState } from "react";
import type { DoctorVerificationRow } from "@shared/types";
import {
  fetchDoctorAppointmentMetrics,
  fetchVerifications,
} from "../lib/api";

export function DoctorsListPage() {
  const [rows, setRows] = useState<DoctorVerificationRow[]>([]);
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      setError(null);
      try {
        const [doctors, metrics] = await Promise.all([
          fetchVerifications("all"),
          fetchDoctorAppointmentMetrics().catch(() => []),
        ]);
        if (cancelled) return;
        setRows(doctors);
        const map: Record<string, number> = {};
        for (const m of metrics) {
          map[m.doctor_id] = Number(m.total_appointments ?? 0);
        }
        setCounts(map);
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Failed");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const sorted = useMemo(() => rows, [rows]);

  return (
    <div>
      <h1 className="page-title">All doctors</h1>
      <p className="page-sub">
        Approved, pending, and rejected accounts. Appointment totals exclude
        patient names.
      </p>
      {error && <div className="error">{error}</div>}
      <div className="card">
        {loading ? (
          <p>Loading…</p>
        ) : (
          <table className="table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Specialty</th>
                <th>Location</th>
                <th>Total appointments</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {sorted.map((row) => (
                <tr key={row.id}>
                  <td>{row.profiles?.full_name ?? "Unknown"}</td>
                  <td>{row.specialty}</td>
                  <td>{row.location ?? "—"}</td>
                  <td>{counts[row.id] ?? 0}</td>
                  <td>
                    <span className={`badge ${row.verification_status}`}>
                      {row.verification_status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
