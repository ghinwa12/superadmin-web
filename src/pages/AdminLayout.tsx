import { useEffect, useState } from "react";
import { Navigate, NavLink, Outlet, useNavigate } from "react-router-dom";
import { useAuth } from "../lib/auth";
import { adminOverview } from "../lib/adminApi";
import styles from "./Admin.module.css";

export default function AdminLayout() {
  const { session, isSuperadmin, loading, signOut } = useAuth();
  const navigate = useNavigate();
  const [pending, setPending] = useState<number | null>(null);

  const isAdmin = isSuperadmin;

  useEffect(() => {
    if (!isAdmin) return;
    adminOverview()
      .then((o) => setPending(o.doctors_pending))
      .catch(() => setPending(null));
  }, [isAdmin]);

  if (loading) return <div className={styles.empty}>Loading…</div>;
  if (!session || !isAdmin) return <Navigate to="/login" replace />;

  const link = ({ isActive }: { isActive: boolean }) =>
    `${styles.navLink} ${isActive ? styles.navActive : ""}`;

  return (
    <div className={styles.shell}>
      <nav className={styles.nav} aria-label="Admin">
        <div className={styles.brand}>
          DocLab
          <small>Super admin</small>
        </div>
        <NavLink to="/" end className={link}>
          Overview
        </NavLink>
        <NavLink to="/verification" className={link}>
          Verification queue
          {pending ? <span className={styles.navCount}>{pending}</span> : null}
        </NavLink>
        <NavLink to="/doctors" className={link}>
          All doctors
        </NavLink>
        <NavLink to="/billing" className={link}>
          Billing
        </NavLink>
        <div className={styles.navFoot}>
          <span>{session?.user.email}</span>
          <button
            type="button"
            className={styles.signOut}
            onClick={async () => {
              await signOut();
              navigate("/login", { replace: true });
            }}
          >
            Sign out
          </button>
        </div>
      </nav>
      <main className={styles.main}>
        <Outlet context={{ onPendingChange: setPending }} />
      </main>
    </div>
  );
}
