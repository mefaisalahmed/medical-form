/**
 * Converts between the React FormData shape and the Supabase CareRecord shape.
 * Keeping the mapping isolated here means neither the form nor the DB client
 * needs to know about each other's field naming conventions.
 */

import type { CareRecord } from './supabase';

// ─── Local FormData type (mirrors PatientCareForm.tsx) ─────────────────────

export interface FormData {
  patientName: string;
  date: string;
  dayOfWeek: string;
  mood: string;
  painLevel: string;
  alertnessLevel: string;
  meals: { time: string; food: string }[];
  toilet: { wet: boolean; bm: boolean }[];
  personalCare: { label: string; self: boolean; withHelp: boolean; careGiver: boolean }[];
  personalCareCustom: { label: string; self: boolean; withHelp: boolean; careGiver: boolean }[];
  therapy: { label: string; checked: boolean }[];
  therapyCustom: { label: string; checked: boolean }[];
  housekeeping: { label: string; checked: boolean }[];
  housekeepingCustom: { label: string; checked: boolean }[];
  appointments: string[];
  plansForTomorrow: string[];
  medications: { name: string; dose: string; time: string }[];
  activities: { name: string; time: string }[];
  vitals: {
    bloodSugar: string;
    heartRate: string;
    bloodPressure: string;
    oxygenLevel: string;
    temperature: string;
  };
  notes: string[];
  supplies: string[];
}

/** FormData → CareRecord (ready to INSERT/UPDATE) */
export function formToRecord(form: FormData): CareRecord {
  const allPersonalCare = [
    ...form.personalCare,
    ...form.personalCareCustom.filter(x => x.label.trim()),
  ];
  const allTherapy = [
    ...form.therapy,
    ...form.therapyCustom.filter(x => x.label.trim()),
  ];
  const allHousekeeping = [
    ...form.housekeeping,
    ...form.housekeepingCustom.filter(x => x.label.trim()),
  ];

  return {
    patient_name: form.patientName,
    record_date: form.date,
    day_of_week: form.dayOfWeek,
    mood: form.mood,
    pain_level: form.painLevel,
    alertness_level: form.alertnessLevel,
    meals: form.meals,
    toilet: form.toilet,
    personal_care: allPersonalCare.map(item => ({
      label: item.label,
      self: item.self,
      with_help: item.withHelp,
      care_giver: item.careGiver,
    })),
    therapy: allTherapy,
    housekeeping: allHousekeeping,
    appointments: form.appointments.filter(Boolean),
    plans_for_tomorrow: form.plansForTomorrow.filter(Boolean),
    medications: form.medications.filter(m => m.name.trim()),
    activities: form.activities.filter(a => a.name.trim()),
    vitals: {
      blood_sugar: form.vitals.bloodSugar,
      heart_rate: form.vitals.heartRate,
      blood_pressure: form.vitals.bloodPressure,
      oxygen_level: form.vitals.oxygenLevel,
      temperature: form.vitals.temperature,
    },
    notes: form.notes.filter(Boolean),
    supplies: form.supplies.filter(Boolean),
  };
}

/** CareRecord → FormData (for loading a saved record back into the form) */
export function recordToForm(record: CareRecord, initialForm: FormData): FormData {
  // Split personal_care back into fixed + custom
  const fixedLabels = initialForm.personalCare.map(x => x.label);
  const fixedPC = record.personal_care
    .filter(x => fixedLabels.includes(x.label))
    .map(x => ({ label: x.label, self: x.self, withHelp: x.with_help, careGiver: x.care_giver }));
  const customPC = record.personal_care
    .filter(x => !fixedLabels.includes(x.label))
    .map(x => ({ label: x.label, self: x.self, withHelp: x.with_help, careGiver: x.care_giver }));

  // Pad arrays back to original lengths
  const pad = <T>(arr: T[], len: number, empty: T): T[] =>
    [...arr, ...Array(Math.max(0, len - arr.length)).fill(empty)].slice(0, len);

  return {
    patientName: record.patient_name,
    date: record.record_date,
    dayOfWeek: record.day_of_week,
    mood: record.mood,
    painLevel: record.pain_level,
    alertnessLevel: record.alertness_level,
    meals: pad(record.meals, 5, { time: '', food: '' }),
    toilet: pad(record.toilet, 5, { wet: false, bm: false }),
    personalCare: pad(
      fixedPC.length > 0 ? fixedPC : initialForm.personalCare,
      initialForm.personalCare.length,
      { label: '', self: false, withHelp: false, careGiver: false }
    ),
    personalCareCustom: pad(customPC, 3, { label: '', self: false, withHelp: false, careGiver: false }),
    therapy: pad(
      record.therapy.filter(x => initialForm.therapy.find(t => t.label === x.label)),
      initialForm.therapy.length,
      { label: '', checked: false }
    ),
    therapyCustom: pad(
      record.therapy.filter(x => !initialForm.therapy.find(t => t.label === x.label)),
      3,
      { label: '', checked: false }
    ),
    housekeeping: pad(
      record.housekeeping.filter(x => initialForm.housekeeping.find(h => h.label === x.label)),
      initialForm.housekeeping.length,
      { label: '', checked: false }
    ),
    housekeepingCustom: pad(
      record.housekeeping.filter(x => !initialForm.housekeeping.find(h => h.label === x.label)),
      4,
      { label: '', checked: false }
    ),
    appointments: pad(record.appointments, 4, ''),
    plansForTomorrow: pad(record.plans_for_tomorrow, 4, ''),
    medications: pad(record.medications, 5, { name: '', dose: '', time: '' }),
    activities: pad(record.activities, 4, { name: '', time: '' }),
    vitals: {
      bloodSugar: record.vitals.blood_sugar,
      heartRate: record.vitals.heart_rate,
      bloodPressure: record.vitals.blood_pressure,
      oxygenLevel: record.vitals.oxygen_level,
      temperature: record.vitals.temperature,
    },
    notes: pad(record.notes, 5, ''),
    supplies: pad(record.supplies, 5, ''),
  };
}
