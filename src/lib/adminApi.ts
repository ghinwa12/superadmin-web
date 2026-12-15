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
