import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error(
    'Missing Supabase environment variables.\n' +
    'Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY to your .env.local file.\n' +
    'See README.md for setup instructions.'
  );
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

// ─── Database row type (matches the care_records table) ────────────────────

export interface CareRecord {
  id?: string;
  created_at?: string;
  updated_at?: string;

  // Header
  patient_name: string;
  record_date: string;
  day_of_week: string;
  mood: string;
  pain_level: string;
  alertness_level: string;

  // Sections stored as JSONB
  meals: { time: string; food: string }[];
  toilet: { wet: boolean; bm: boolean }[];
  personal_care: { label: string; self: boolean; with_help: boolean; care_giver: boolean }[];
  therapy: { label: string; checked: boolean }[];
  housekeeping: { label: string; checked: boolean }[];
  appointments: string[];
  plans_for_tomorrow: string[];
  medications: { name: string; dose: string; time: string }[];
  activities: { name: string; time: string }[];
  vitals: {
    blood_sugar: string;
    heart_rate: string;
    blood_pressure: string;
    oxygen_level: string;
    temperature: string;
  };
  notes: string[];
  supplies: string[];
}

// ─── CRUD helpers ──────────────────────────────────────────────────────────

/** Save a new record (INSERT) */
export async function saveRecord(record: CareRecord): Promise<{ data: CareRecord | null; error: string | null }> {
  const { data, error } = await supabase
    .from('care_records')
    .insert([{ ...record, updated_at: new Date().toISOString() }])
    .select()
    .single();

  if (error) return { data: null, error: error.message };
  return { data, error: null };
}

/** Update an existing record (UPSERT by id) */
export async function updateRecord(id: string, record: Partial<CareRecord>): Promise<{ error: string | null }> {
  const { error } = await supabase
    .from('care_records')
    .update({ ...record, updated_at: new Date().toISOString() })
    .eq('id', id);

  if (error) return { error: error.message };
  return { error: null };
}

/** Load all records, newest first */
export async function fetchRecords(): Promise<{ data: CareRecord[]; error: string | null }> {
  const { data, error } = await supabase
    .from('care_records')
    .select('*')
    .order('record_date', { ascending: false })
    .order('created_at', { ascending: false });

  if (error) return { data: [], error: error.message };
  return { data: data ?? [], error: null };
}

/** Load a single record by id */
export async function fetchRecord(id: string): Promise<{ data: CareRecord | null; error: string | null }> {
  const { data, error } = await supabase
    .from('care_records')
    .select('*')
    .eq('id', id)
    .single();

  if (error) return { data: null, error: error.message };
  return { data, error: null };
}

/** Delete a record by id */
export async function deleteRecord(id: string): Promise<{ error: string | null }> {
  const { error } = await supabase.from('care_records').delete().eq('id', id);
  if (error) return { error: error.message };
  return { error: null };
}
