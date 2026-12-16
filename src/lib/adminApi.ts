import { supabase } from "./supabase";
import type { DocStatus, DoctorDocument } from "./documents";

export type AdminDoctor = {
  id: string;
  user_id: string;
  full_name: string | null;
  email: string | null;
  phone: string | null;
  specialty: string | null;
  location: string | null;
  bio: string | null;
  verification_status: DocStatus;
  rejection_reason: string | null;
  reviewed_at: string | null;
  created_at: string;
  documents: DoctorDocument[];
  clinics: { name: string; area: string; address: string | null; maps_url: string | null }[];
  patients: number;
  appointments: number;
};

export type AdminOverview = {
  doctors_pending: number;
  doctors_approved: number;
  doctors_rejected: number;
  patients: number;
  appointments: number;
  appointments_7d: number;
  messages_7d: number;
};

export async function adminListDoctors() {
  const { data, error } = await supabase.rpc("admin_list_doctors");
  if (error) throw new Error(error.message);
  return (data ?? []) as AdminDoctor[];
}

export async function adminOverview() {
  const { data, error } = await supabase.rpc("admin_overview");
  if (error) throw new Error(error.message);
  return data as AdminOverview;
}

export async function adminReviewDocument(id: string, status: DocStatus, note?: string) {
  const { error } = await supabase.rpc("admin_review_document", {
    p_document_id: id,
    p_status: status,
    p_note: note ?? null,
  });
  if (error) throw new Error(error.message);
}

export async function adminSetDoctorStatus(id: string, status: DocStatus, reason?: string) {
  const { error } = await supabase.rpc("admin_set_doctor_status", {
    p_doctor_id: id,
    p_status: status,
    p_reason: reason ?? null,
  });
  if (error) throw new Error(error.message);
}

export type BillingDoctor = {
  doctor_id: string;
  full_name: string | null;
  specialty: string | null;
  billing_price: number | null;
  price_each: number;
  unsettled_count: number;
  amount_owed: number;
  completed_total: number;
  last_settled_at: string | null;
  paid_total: number;
};

export async function adminBillingOverview() {
  const { data, error } = await supabase.rpc("admin_billing_overview");
  if (error) throw new Error(error.message);
  const out = data as { default_price: number; doctors: BillingDoctor[] };
  return { defaultPrice: Number(out.default_price), doctors: out.doctors ?? [] };
}

/** doctorId omitted = the default price; price null with a doctor = back to the default. */
export async function adminSetBillingPrice(price: number | null, doctorId?: string) {
  const { error } = await supabase.rpc("admin_set_billing_price", { p_price: price, p_doctor_id: doctorId ?? null });
  if (error) throw new Error(error.message);
}

export async function adminSettleDoctor(doctorId: string) {
  const { data, error } = await supabase.rpc("admin_settle_doctor", { p_doctor_id: doctorId });
  if (error) throw new Error(error.message);
  return data as { id: string; appointments_count: number; amount: number };
}

/** Doctors who signed up with a phone only get an internal login address that is never shown. */
export const displayEmail = (email: string | null) =>
  !email ? "—" : email.endsWith("@phone.doclab.app") ? "None (signs in with phone)" : email;

export async function adminResetDoctorPassword(userId: string, password: string) {
  const { error } = await supabase.functions.invoke("admin-reset-password", {
    body: { user_id: userId, password },
  });
  if (error) {
    const ctx = (error as { context?: Response }).context;
    const payload = ctx && typeof ctx.json === "function" ? await ctx.json().catch(() => null) : null;
    throw new Error(payload?.error ?? "Could not reset the password");
  }
}
