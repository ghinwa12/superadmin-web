import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { adminOverview, type AdminOverview as Stats } from "../lib/adminApi";
import styles from "./Admin.module.css";

export default function AdminOverview() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    adminOverview()
      .then(setStats)
      .catch((e) => setError(e instanceof Error ? e.message : "Could not load"));
  }, []);

  const tiles: [string, keyof Stats][] = [
    ["Waiting for review", "doctors_pending"],
    ["Approved doctors", "doctors_approved"],
    ["Rejected doctors", "doctors_rejected"],
    ["Patients", "patients"],
    ["Appointments (all time)", "appointments"],
    ["Appointments (7 days)", "appointments_7d"],
    ["Messages (7 days)", "messages_7d"],
  ];

  return (
    <>
      <div className={styles.pageHead}>
        <div>
          <h1>Overview</h1>
          <p>Platform health at a glance.</p>
        </div>
        <Link to="/verification" className={`${styles.btn} ${styles.btnOk}`} style={{ textDecoration: "none" }}>
          Review doctors
        </Link>
      </div>
      {error && <div className={styles.error}>{error}</div>}
      <div className={styles.kpis}>
        {tiles.map(([label, key]) => (
          <div key={key} className={styles.kpi}>
            <span>{label}</span>
            <strong>{stats ? stats[key] : "—"}</strong>
          </div>
        ))}
      </div>
    </>
  );
}
