import { supabase } from "./supabase";

export type DocType =
  | "national_id"
  | "practice_license"
  | "syndicate_card"
  | "medical_degree"
  | "specialty_certificate"
  | "profile_photo";

export type DocStatus = "pending" | "approved" | "rejected";

export type DoctorDocument = {
  id: string;
  doctor_id: string;
  doc_type: DocType;
  storage_path: string;
  status: DocStatus;
  review_note: string | null;
  uploaded_at: string;
  reviewed_at: string | null;
};

export const DOC_TYPES: { type: DocType; label: string; hint: string; required: boolean }[] = [
  { type: "national_id", label: "ID card or passport", hint: "Lebanese ID (front) or passport photo page", required: true },
  { type: "practice_license", label: "Practice license (إذن مزاولة المهنة)", hint: "Issued by the Ministry of Public Health", required: true },
  { type: "syndicate_card", label: "Order of Physicians card", hint: "Beirut or Tripoli Order membership card", required: true },
  { type: "medical_degree", label: "Medical degree", hint: "MD diploma", required: false },
  { type: "specialty_certificate", label: "Specialty certificate", hint: "Board or specialty certificate, if any", required: false },
  { type: "profile_photo", label: "Professional photo", hint: "Clear headshot shown to patients", required: false },
];

export const docLabel = (type: DocType) => DOC_TYPES.find((d) => d.type === type)?.label ?? type;

function extOf(file: File) {
  const parts = file.name.split(".");
  return parts.length > 1 ? parts.pop()!.toLowerCase() : "bin";
}

export async function listMyDocuments(doctorId: string) {
  const { data, error } = await supabase.from("doctor_documents").select("*").eq("doctor_id", doctorId);
  if (error) throw new Error(error.message);
  return (data ?? []) as DoctorDocument[];
}

/** Uploads to the private bucket under the user's folder and records it for review. */
export async function uploadDoctorDocument(userId: string, doctorId: string, type: DocType, file: File) {
  if (file.size > 10 * 1024 * 1024) throw new Error("Files must be under 10 MB.");
  const path = `${userId}/${type}-${Date.now()}.${extOf(file)}`;
  const { error: upErr } = await supabase.storage.from("doctor-credentials").upload(path, file, { upsert: true });
  if (upErr) throw new Error(upErr.message);
  const { error } = await supabase
    .from("doctor_documents")
    .upsert({ doctor_id: doctorId, doc_type: type, storage_path: path }, { onConflict: "doctor_id,doc_type" });
  if (error) throw new Error(error.message);
  return path;
}

export async function signedCredentialUrl(path: string) {
  const { data, error } = await supabase.storage.from("doctor-credentials").createSignedUrl(path, 60 * 10);
  if (error) throw new Error(error.message);
  return data.signedUrl;
}
