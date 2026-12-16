import { useCallback, useEffect, useMemo, useState } from "react";
import {
  adminBillingOverview,
  adminSetBillingPrice,
  adminSettleDoctor,
  type BillingDoctor,
} from "../lib/adminApi";
import styles from "./Admin.module.css";

const usd = (n: number) => `$${Number(n).toFixed(2)}`;
const day = (iso: string | null) => (iso ? new Date(iso).toLocaleDateString() : "Never");

export default function AdminBilling() {
  const [doctors, setDoctors] = useState<BillingDoctor[]>([]);
  const [defaultPrice, setDefaultPrice] = useState(1);
  const [priceDraft, setPriceDraft] = useState("1.00");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [query, setQuery] = useState("");

  const load = useCallback(async () => {
    try {
      const data = await adminBillingOverview();
      setDoctors(data.doctors);
      setDefaultPrice(data.defaultPrice);
      setPriceDraft(data.defaultPrice.toFixed(2));
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load billing");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const run = async (key: string, task: () => Promise<string | void>) => {
    setBusy(key);
    setError(null);
    setNotice(null);
    try {
      const msg = await task();
      await load();
      if (msg) setNotice(msg);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong");
    } finally {
      setBusy(null);
    }
  };

  const saveDefault = () => {
    const price = Number(priceDraft);
    if (!Number.isFinite(price) || price < 0) {
      setError("Enter a price of 0 or more, for example 0.50 or 1.");
      return;
    }
    void run("default", async () => {
      await adminSetBillingPrice(price);
      return `Default price set to ${usd(price)} per completed appointment. Already completed ones keep their price.`;
    });
  };

  const saveDoctorPrice = (d: BillingDoctor, raw: string) => {
    const trimmed = raw.trim();
    const price = trimmed === "" ? null : Number(trimmed);
    if (price !== null && (!Number.isFinite(price) || price < 0)) {
      setError("Enter a price of 0 or more, or leave it empty to use the default.");
      return;
    }
    if (price === d.billing_price || (price === null && d.billing_price === null)) return;
    void run(`price-${d.doctor_id}`, async () => {
      await adminSetBillingPrice(price, d.doctor_id);
      return `${d.full_name ?? "Doctor"} now pays ${price === null ? `the default (${usd(defaultPrice)})` : usd(price)} per completed appointment.`;
    });
  };

  const settle = (d: BillingDoctor) => {
    if (!window.confirm(`Mark ${usd(d.amount_owed)} from ${d.full_name ?? "this doctor"} (${d.unsettled_count} appointments) as paid?`))
      return;
    void run(`settle-${d.doctor_id}`, async () => {
      const r = await adminSettleDoctor(d.doctor_id);
      return `Settled ${usd(r.amount)} for ${r.appointments_count} appointments. Counting starts again from zero.`;
    });
  };

  const totalOwed = doctors.reduce((s, d) => s + Number(d.amount_owed), 0);
  const totalPaid = doctors.reduce((s, d) => s + Number(d.paid_total), 0);
  const withBalance = doctors.filter((d) => d.unsettled_count > 0).length;

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return doctors.filter((d) => !q || [d.full_name, d.specialty].some((v) => v?.toLowerCase().includes(q)));
  }, [doctors, query]);

  return (
    <>
      <div className={styles.pageHead}>
        <div>
          <h1>Billing</h1>
          <p>Doctors pay per completed appointment. Only counts are shown here, never patient details.</p>
        </div>
      </div>
      {error && <div className={styles.error} role="alert">{error}</div>}
      {notice && <div className={styles.notice} role="status">{notice}</div>}

      <div className={styles.kpis}>
        <div className={styles.kpi}>
          <span>Owed now</span>
          <strong>{usd(totalOwed)}</strong>
        </div>
        <div className={styles.kpi}>
          <span>Doctors with a balance</span>
          <strong>{withBalance}</strong>
        </div>
        <div className={styles.kpi}>
          <span>Paid so far</span>
          <strong>{usd(totalPaid)}</strong>
        </div>
        <div className={styles.kpi}>
          <span>Default price per appointment</span>
          <div className={styles.priceRow}>
            <span className={styles.currency}>$</span>
            <input
              className={styles.priceInput}
              inputMode="decimal"
              aria-label="Default price per completed appointment in US dollars"
              value={priceDraft}
              onChange={(e) => setPriceDraft(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && saveDefault()}
            />
            <button
              type="button"
              className={`${styles.btn} ${styles.btnOk}`}
              onClick={saveDefault}
              disabled={busy === "default" || Number(priceDraft) === defaultPrice}
            >
              Save
            </button>
          </div>
        </div>
      </div>

      <div className={styles.panel}>
        <div className={styles.panelHead}>
          <h2>Approved doctors</h2>
          <input
            className={styles.search}
            type="search"
            placeholder="Search name or specialty"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label="Search doctors"
          />
        </div>
        {loading ? (
          <div className={styles.empty}>Loading…</div>
        ) : shown.length === 0 ? (
          <div className={styles.empty}>No approved doctors yet.</div>
        ) : (
          <table className={styles.table}>
            <thead>
              <tr>
                <th>Doctor</th>
                <th>Completed since last payment</th>
                <th>Price each (USD)</th>
                <th>Amount owed</th>
                <th>Last settled</th>
                <th>Paid so far</th>
                <th aria-label="Action" />
              </tr>
            </thead>
            <tbody>
              {shown.map((d) => (
                <tr key={d.doctor_id} className={styles.staticRow}>
                  <td>
                    <div className={styles.name}>{d.full_name ?? "—"}</div>
                    <div className={styles.sub}>{d.specialty ?? ""}</div>
                  </td>
                  <td>{d.unsettled_count}</td>
                  <td>
                    <input
                      key={`${d.doctor_id}-${d.billing_price}`}
                      className={styles.priceInput}
                      inputMode="decimal"
                      aria-label={`Price per appointment for ${d.full_name ?? "doctor"}`}
                      placeholder={`${Number(defaultPrice).toFixed(2)} (default)`}
                      defaultValue={d.billing_price === null ? "" : Number(d.billing_price).toFixed(2)}
                      disabled={busy === `price-${d.doctor_id}`}
                      onBlur={(e) => saveDoctorPrice(d, e.target.value)}
                      onKeyDown={(e) => e.key === "Enter" && (e.target as HTMLInputElement).blur()}
                    />
                  </td>
                  <td>
                    <strong>{usd(d.amount_owed)}</strong>
                  </td>
                  <td>{day(d.last_settled_at)}</td>
                  <td>{usd(d.paid_total)}</td>
                  <td>
                    <button
                      type="button"
                      className={`${styles.btn} ${styles.btnOk}`}
                      disabled={d.unsettled_count === 0 || busy === `settle-${d.doctor_id}`}
                      onClick={() => settle(d)}
                    >
                      Mark as settled
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </>
  );
}
