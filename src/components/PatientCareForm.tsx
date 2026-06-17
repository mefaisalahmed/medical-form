'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { saveRecord, updateRecord, fetchRecords, deleteRecord } from '@/lib/supabase';
import type { CareRecord } from '@/lib/supabase';
import { formToRecord, recordToForm } from '@/lib/formMapper';

// ─── Types ───────────────────────────────────────────────────────────────────

interface MealEntry { time: string; food: string }
interface ToiletEntry { wet: boolean; bm: boolean }
interface MedicationEntry { name: string; dose: string; time: string }
interface ActivityEntry { name: string; time: string }
interface VitalsEntry { bloodSugar: string; heartRate: string; bloodPressure: string; oxygenLevel: string; temperature: string }
interface PersonalCareItem { label: string; self: boolean; withHelp: boolean; careGiver: boolean }
interface ChecklistItem { label: string; checked: boolean }

interface FormData {
  patientName: string;
  date: string;
  dayOfWeek: string;
  mood: string;
  painLevel: string;
  alertnessLevel: string;
  meals: MealEntry[];
  toilet: ToiletEntry[];
  personalCare: PersonalCareItem[];
  personalCareCustom: PersonalCareItem[];
  therapy: ChecklistItem[];
  therapyCustom: ChecklistItem[];
  housekeeping: ChecklistItem[];
  housekeepingCustom: ChecklistItem[];
  appointments: string[];
  plansForTomorrow: string[];
  medications: MedicationEntry[];
  activities: ActivityEntry[];
  vitals: VitalsEntry;
  notes: string[];
  supplies: string[];
}

// ─── Initial State ────────────────────────────────────────────────────────────

const initialForm: FormData = {
  patientName: '',
  date: '',
  dayOfWeek: '',
  mood: '',
  painLevel: '',
  alertnessLevel: '',
  meals: Array(5).fill(null).map(() => ({ time: '', food: '' })),
  toilet: Array(5).fill(null).map(() => ({ wet: false, bm: false })),
  personalCare: [
    { label: 'BATH / SHOWER', self: false, withHelp: false, careGiver: false },
    { label: 'BED BATH', self: false, withHelp: false, careGiver: false },
    { label: 'BRUSH TEETH', self: false, withHelp: false, careGiver: false },
    { label: 'GROOMING', self: false, withHelp: false, careGiver: false },
    { label: 'DRESSING', self: false, withHelp: false, careGiver: false },
    { label: 'EATING', self: false, withHelp: false, careGiver: false },
    { label: 'WALKING', self: false, withHelp: false, careGiver: false },
  ],
  personalCareCustom: Array(3).fill(null).map(() => ({ label: '', self: false, withHelp: false, careGiver: false })),
  therapy: [
    { label: 'ARMS', checked: false }, { label: 'HANDS', checked: false },
    { label: 'NECK', checked: false }, { label: 'SHOULDERS', checked: false },
    { label: 'BACK', checked: false }, { label: 'LEGS / FEET', checked: false },
    { label: 'SPEECH', checked: false },
  ],
  therapyCustom: Array(3).fill(null).map(() => ({ label: '', checked: false })),
  housekeeping: [
    { label: 'CLEANING', checked: false }, { label: 'SWEEP / MOP', checked: false },
    { label: 'DUSTING', checked: false }, { label: 'LAUNDRY', checked: false },
    { label: 'MAKE BED', checked: false }, { label: 'COOKING', checked: false },
  ],
  housekeepingCustom: Array(4).fill(null).map(() => ({ label: '', checked: false })),
  appointments: Array(4).fill(''),
  plansForTomorrow: Array(4).fill(''),
  medications: Array(5).fill(null).map(() => ({ name: '', dose: '', time: '' })),
  activities: Array(4).fill(null).map(() => ({ name: '', time: '' })),
  vitals: { bloodSugar: '', heartRate: '', bloodPressure: '', oxygenLevel: '', temperature: '' },
  notes: Array(5).fill(''),
  supplies: Array(5).fill(''),
};

// ─── Sub-components ───────────────────────────────────────────────────────────

const SectionHeader = ({ children, color }: { children: React.ReactNode; color: string }) => (
  <div className={`${color} text-center font-bold text-xs py-1.5 px-2 tracking-wider`}>{children}</div>
);

const CheckboxSquare = ({ checked, onChange, color = 'border-pink-400' }: { checked: boolean; onChange: () => void; color?: string }) => (
  <button type="button" onClick={onChange}
    className={`w-4 h-4 border-2 ${color} flex items-center justify-center flex-shrink-0 rounded-sm transition-colors`}
    style={{ background: checked ? undefined : 'white' }}>
    {checked && (
      <svg className="w-2.5 h-2.5 text-gray-700" fill="none" viewBox="0 0 12 12">
        <path d="M2 6l3 3 5-5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    )}
  </button>
);

const LineInput = ({ value, onChange, placeholder = '', className = '', type = 'text' }: {
  value: string; onChange: (v: string) => void; placeholder?: string; className?: string; type?: string
}) => (
  <input type={type} value={value} onChange={e => onChange(e.target.value)} placeholder={placeholder}
    className={`bg-transparent border-b border-gray-300 focus:border-gray-500 outline-none text-xs w-full px-1 py-0.5 ${className}`} />
);

// ─── Toast ───────────────────────────────────────────────────────────────────

type ToastType = 'success' | 'error' | 'loading';
interface Toast { message: string; type: ToastType }

// ─── Main Component ───────────────────────────────────────────────────────────

export default function PatientCareForm() {
  const [form, setForm] = useState<FormData>(initialForm);
  const [currentId, setCurrentId] = useState<string | null>(null);
  const [records, setRecords] = useState<CareRecord[]>([]);
  const [showHistory, setShowHistory] = useState(false);
  const [toast, setToast] = useState<Toast | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [isLoadingHistory, setIsLoadingHistory] = useState(false);
  const [supabaseReady, setSupabaseReady] = useState<boolean | null>(null);
  const printRef = useRef<HTMLDivElement>(null);

  // ── Check if Supabase env vars are present ──
  useEffect(() => {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    setSupabaseReady(Boolean(url && key));
  }, []);

  const showToast = (message: string, type: ToastType, duration = 3000) => {
    setToast({ message, type });
    if (type !== 'loading') setTimeout(() => setToast(null), duration);
  };

  const update = (path: string, value: unknown) => {
    setForm(prev => {
      const next = JSON.parse(JSON.stringify(prev)) as Record<string, unknown>;
      const keys = path.split('.');
      let cur: Record<string, unknown> = next;
      for (let i = 0; i < keys.length - 1; i++) cur = cur[keys[i]] as Record<string, unknown>;
      cur[keys[keys.length - 1]] = value;
      return next as unknown as FormData;
    });
  };

  // ── Save to Supabase ──
  const handleSave = async () => {
    if (!supabaseReady) {
      showToast('Supabase is not configured. See setup instructions.', 'error', 5000);
      return;
    }
    if (!form.patientName.trim()) { showToast('Please enter a patient name before saving.', 'error'); return; }
    if (!form.date) { showToast('Please set the record date before saving.', 'error'); return; }

    setIsSaving(true);
    showToast('Saving…', 'loading');

    const record = formToRecord(form);

    if (currentId) {
      const { error } = await updateRecord(currentId, record);
      setIsSaving(false);
      if (error) { showToast(`Update failed: ${error}`, 'error', 5000); return; }
      showToast('Record updated ✓', 'success');
    } else {
      const { data, error } = await saveRecord(record);
      setIsSaving(false);
      if (error) { showToast(`Save failed: ${error}`, 'error', 5000); return; }
      if (data?.id) setCurrentId(data.id);
      showToast('Record saved ✓', 'success');
    }
  };

  // ── Load history ──
  const handleShowHistory = useCallback(async () => {
    if (!supabaseReady) {
      showToast('Supabase is not configured.', 'error');
      return;
    }
    setIsLoadingHistory(true);
    setShowHistory(true);
    const { data, error } = await fetchRecords();
    setIsLoadingHistory(false);
    if (error) { showToast(`Failed to load history: ${error}`, 'error', 5000); return; }
    setRecords(data);
  }, [supabaseReady]);

  // ── Load a record into the form ──
  const handleLoadRecord = (record: CareRecord) => {
    const loaded = recordToForm(record, initialForm);
    setForm(loaded);
    setCurrentId(record.id ?? null);
    setShowHistory(false);
    showToast(`Loaded record for ${record.patient_name} (${record.record_date})`, 'success');
  };

  // ── Delete a record ──
  const handleDelete = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!confirm('Delete this record? This cannot be undone.')) return;
    const { error } = await deleteRecord(id);
    if (error) { showToast(`Delete failed: ${error}`, 'error'); return; }
    setRecords(prev => prev.filter(r => r.id !== id));
    if (currentId === id) { setCurrentId(null); setForm(initialForm); }
    showToast('Record deleted', 'success');
  };

  const handleNew = () => {
    if (!confirm('Start a new form? Unsaved changes will be lost.')) return;
    setForm(initialForm);
    setCurrentId(null);
  };

  const handlePrint = () => window.print();

  const days = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
  const moods = [
    { icon: '😄', label: 'AWESOME' }, { icon: '🙂', label: 'GOOD' },
    { icon: '😐', label: 'OK' }, { icon: '😞', label: 'DOWN' },
    { icon: '🤒', label: 'SICK' }, { icon: '😣', label: 'IN PAIN' },
  ];

  return (
    <div className="min-h-screen bg-gray-100 py-6 px-4">

      {/* ── Toast ── */}
      {toast && (
        <div className={`no-print fixed top-4 right-4 z-50 px-4 py-3 rounded-lg shadow-lg text-sm font-semibold transition-all ${
          toast.type === 'success' ? 'bg-green-500 text-white' :
          toast.type === 'error'   ? 'bg-red-500 text-white' :
                                     'bg-blue-500 text-white'
        }`}>
          {toast.type === 'loading' && <span className="mr-2 animate-pulse">⏳</span>}
          {toast.message}
        </div>
      )}

      {/* ── History Panel ── */}
      {showHistory && (
        <div className="no-print fixed inset-0 z-40 bg-black/50 flex items-center justify-center p-4" onClick={() => setShowHistory(false)}>
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-2xl max-h-[80vh] overflow-hidden flex flex-col" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between px-5 py-4 border-b">
              <h2 className="font-bold text-gray-800 text-base">📋 Saved Records</h2>
              <button onClick={() => setShowHistory(false)} className="text-gray-400 hover:text-gray-600 text-xl font-bold">✕</button>
            </div>
            <div className="overflow-y-auto flex-1 p-4">
              {isLoadingHistory && <p className="text-center text-gray-400 py-8">Loading records…</p>}
              {!isLoadingHistory && records.length === 0 && (
                <p className="text-center text-gray-400 py-8">No records saved yet.</p>
              )}
              {!isLoadingHistory && records.map(record => (
                <div key={record.id}
                  onClick={() => handleLoadRecord(record)}
                  className="flex items-center justify-between p-3 rounded-lg border border-gray-100 hover:border-blue-300 hover:bg-blue-50 cursor-pointer mb-2 transition-colors group">
                  <div>
                    <div className="font-semibold text-sm text-gray-800">{record.patient_name || 'Unnamed Patient'}</div>
                    <div className="text-xs text-gray-400 mt-0.5">
                      {record.record_date} {record.mood && `· Mood: ${record.mood}`}
                      {record.updated_at && ` · Saved ${new Date(record.updated_at).toLocaleString()}`}
                    </div>
                  </div>
                  <button
                    onClick={e => record.id && handleDelete(record.id, e)}
                    className="opacity-0 group-hover:opacity-100 text-red-400 hover:text-red-600 px-2 py-1 rounded transition-all text-sm"
                  >🗑️</button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ── Toolbar ── */}
      <div className="no-print max-w-4xl mx-auto mb-4 flex items-center justify-between flex-wrap gap-2">
        <div className="flex items-center gap-3">
          <h1 className="text-lg font-bold text-gray-700">🏥 Patient Daily Care Tracker</h1>
          {currentId && (
            <span className="text-xs bg-green-100 text-green-700 font-semibold px-2 py-1 rounded-full">
              ● Editing saved record
            </span>
          )}
          {!supabaseReady && supabaseReady !== null && (
            <span className="text-xs bg-yellow-100 text-yellow-700 font-semibold px-2 py-1 rounded-full">
              ⚠ Supabase not connected
            </span>
          )}
        </div>
        <div className="flex gap-2 flex-wrap">
          <button onClick={handleNew}
            className="bg-gray-200 hover:bg-gray-300 text-gray-700 text-sm font-semibold px-3 py-2 rounded-lg shadow transition-colors">
            ＋ New
          </button>
          <button onClick={handleShowHistory}
            className="bg-indigo-100 hover:bg-indigo-200 text-indigo-700 text-sm font-semibold px-3 py-2 rounded-lg shadow transition-colors">
            📋 History
          </button>
          <button onClick={handleSave} disabled={isSaving}
            className="bg-emerald-500 hover:bg-emerald-600 disabled:opacity-50 text-white text-sm font-semibold px-4 py-2 rounded-lg shadow transition-colors">
            {isSaving ? '⏳ Saving…' : currentId ? '💾 Update Record' : '💾 Save to Database'}
          </button>
          <button onClick={handlePrint}
            className="bg-blue-500 hover:bg-blue-600 text-white text-sm font-semibold px-4 py-2 rounded-lg shadow transition-colors">
            🖨️ Print / PDF
          </button>
        </div>
      </div>

      {/* ── Form ── */}
      <div ref={printRef} className="print-container max-w-4xl mx-auto bg-white shadow-lg rounded-lg overflow-hidden p-4 space-y-3">

        {/* HEADER */}
        <div className="border-2 border-pink-300 rounded overflow-hidden">
          <div className="grid grid-cols-2">
            <div className="bg-pink-100 border-r border-pink-300 p-2 flex items-center gap-2">
              <span className="font-bold text-xs text-pink-700 whitespace-nowrap">PATIENT:</span>
              <input type="text" value={form.patientName} onChange={e => update('patientName', e.target.value)}
                placeholder="Enter patient name"
                className="flex-1 bg-transparent border-b border-pink-300 outline-none text-sm px-1" />
            </div>
            <div className="bg-blue-50 p-2 flex items-center gap-2">
              <span className="font-bold text-xs text-blue-700 whitespace-nowrap">DATE:</span>
              <input type="date" value={form.date} onChange={e => update('date', e.target.value)}
                className="bg-transparent border-b border-blue-300 outline-none text-sm flex-1 px-1" />
              <div className="flex gap-1 ml-2">
                {days.map((d, i) => (
                  <button key={i} type="button" onClick={() => update('dayOfWeek', String(i))}
                    className={`w-6 h-6 text-xs font-bold rounded transition-colors border ${
                      form.dayOfWeek === String(i) ? 'bg-blue-500 text-white border-blue-500' : 'border-blue-300 text-blue-600 hover:bg-blue-100'}`}>
                    {d}
                  </button>
                ))}
              </div>
            </div>
          </div>
          <div className="border-t border-pink-300 bg-white p-2 flex flex-wrap items-center gap-4">
            <span className="font-bold text-xs text-pink-700">PATIENT MOOD:</span>
            <div className="flex gap-3">
              {moods.map(m => (
                <button key={m.label} type="button" onClick={() => update('mood', m.label)}
                  className={`flex flex-col items-center text-xs transition-opacity ${form.mood === m.label ? 'opacity-100 font-bold' : 'opacity-50 hover:opacity-80'}`}>
                  <span className="text-xl">{m.icon}</span>
                  <span className="text-[9px]">{m.label}</span>
                </button>
              ))}
            </div>
            <div className="ml-auto flex items-center gap-4">
              {(['PAIN', 'ALERTNESS'] as const).map(type => (
                <div key={type} className="flex items-center gap-2">
                  <span className="font-bold text-xs text-gray-600">{type}:</span>
                  {(['LOW', 'MED', 'HIGH'] as const).map(lvl => (
                    <label key={lvl} className="flex items-center gap-1 cursor-pointer">
                      <div onClick={() => update(type === 'PAIN' ? 'painLevel' : 'alertnessLevel', lvl)}
                        className={`w-3.5 h-3.5 rounded-sm border-2 flex items-center justify-center cursor-pointer ${
                          lvl === 'LOW' ? 'border-green-400' : lvl === 'MED' ? 'border-yellow-400' : 'border-red-400'
                        } ${(type === 'PAIN' ? form.painLevel : form.alertnessLevel) === lvl
                            ? (lvl === 'LOW' ? 'bg-green-400' : lvl === 'MED' ? 'bg-yellow-400' : 'bg-red-400')
                            : 'bg-white'}`} />
                      <span className={`text-[10px] font-semibold ${lvl === 'LOW' ? 'text-green-600' : lvl === 'MED' ? 'text-yellow-600' : 'text-red-600'}`}>{lvl}</span>
                    </label>
                  ))}
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* MEALS + TOILET */}
        <div className="grid grid-cols-3 gap-3">
          <div className="col-span-2 border-2 border-yellow-300 rounded overflow-hidden">
            <div className="grid grid-cols-4 bg-yellow-100">
              <div className="border-r border-yellow-300 text-center font-bold text-xs py-1.5 text-yellow-700">TIME</div>
              <div className="col-span-3 text-center font-bold text-xs py-1.5 text-yellow-700">MEALS</div>
            </div>
            {form.meals.map((m, i) => (
              <div key={i} className="grid grid-cols-4 border-t border-yellow-200">
                <div className="border-r border-yellow-200 p-1"><LineInput value={m.time} onChange={v => update(`meals.${i}.time`, v)} type="time" /></div>
                <div className="col-span-3 p-1"><LineInput value={m.food} onChange={v => update(`meals.${i}.food`, v)} placeholder="Enter meal..." /></div>
              </div>
            ))}
          </div>
          <div className="border-2 border-green-300 rounded overflow-hidden">
            <div className="grid grid-cols-3 bg-green-100">
              <div className="col-span-1 text-center font-bold text-xs py-1.5 text-green-700">TOILET</div>
              <div className="text-center font-bold text-xs py-1.5 text-green-700 border-l border-green-300">WET</div>
              <div className="text-center font-bold text-xs py-1.5 text-green-700 border-l border-green-300">BM</div>
            </div>
            {form.toilet.map((t, i) => (
              <div key={i} className="grid grid-cols-3 border-t border-green-200">
                <div className="p-1 border-r border-green-200" />
                <div className="flex items-center justify-center p-2 border-r border-green-200">
                  <CheckboxSquare checked={t.wet} onChange={() => update(`toilet.${i}.wet`, !t.wet)} color="border-green-400" />
                </div>
                <div className="flex items-center justify-center p-2">
                  <CheckboxSquare checked={t.bm} onChange={() => update(`toilet.${i}.bm`, !t.bm)} color="border-green-400" />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* PERSONAL CARE + THERAPY + HOUSEKEEPING + PLANS */}
        <div className="grid grid-cols-4 gap-3">
          {/* Personal Care */}
          <div className="border-2 border-pink-300 rounded overflow-hidden">
            <SectionHeader color="bg-pink-200 text-pink-800">PERSONAL CARE</SectionHeader>
            <div className="grid grid-cols-4 bg-pink-50 border-b border-pink-200">
              <div className="col-span-1" />
              <div className="text-center text-[9px] font-bold py-1 text-pink-600">SELF</div>
              <div className="text-center text-[9px] font-bold py-1 text-pink-600">WITH<br />HELP</div>
              <div className="text-center text-[9px] font-bold py-1 text-pink-600">CARE<br />GIVER</div>
            </div>
            {[...form.personalCare, ...form.personalCareCustom].map((item, i) => {
              const isCustom = i >= form.personalCare.length;
              const customIdx = i - form.personalCare.length;
              return (
                <div key={i} className="grid grid-cols-4 border-t border-pink-100 items-center">
                  <div className="col-span-1 p-1">
                    {isCustom ? (
                      <input type="text" value={item.label} onChange={e => update(`personalCareCustom.${customIdx}.label`, e.target.value)}
                        placeholder="Custom..." className="text-[9px] w-full bg-transparent border-b border-gray-200 outline-none" />
                    ) : (
                      <span className="text-[9px] font-medium text-gray-600">{item.label}</span>
                    )}
                  </div>
                  {(['self', 'withHelp', 'careGiver'] as const).map(key => (
                    <div key={key} className="flex items-center justify-center py-1.5">
                      <CheckboxSquare checked={item[key]}
                        onChange={() => { if (isCustom) update(`personalCareCustom.${customIdx}.${key}`, !item[key]); else update(`personalCare.${i}.${key}`, !item[key]); }}
                        color={key === 'self' ? 'border-pink-300' : key === 'withHelp' ? 'border-yellow-300' : 'border-green-300'} />
                    </div>
                  ))}
                </div>
              );
            })}
          </div>

          {/* Therapy */}
          <div className="border-2 border-purple-300 rounded overflow-hidden">
            <SectionHeader color="bg-purple-200 text-purple-800">THERAPY</SectionHeader>
            {[...form.therapy, ...form.therapyCustom].map((item, i) => {
              const isCustom = i >= form.therapy.length;
              const customIdx = i - form.therapy.length;
              return (
                <div key={i} className="flex items-center gap-2 px-2 py-1.5 border-t border-purple-100">
                  <div className="flex-1">
                    {isCustom ? (
                      <input type="text" value={item.label} onChange={e => update(`therapyCustom.${customIdx}.label`, e.target.value)}
                        placeholder="Custom..." className="text-[10px] w-full bg-transparent border-b border-gray-200 outline-none" />
                    ) : (
                      <span className="text-[10px] font-medium text-gray-600">{item.label}</span>
                    )}
                  </div>
                  <CheckboxSquare checked={item.checked}
                    onChange={() => { if (isCustom) update(`therapyCustom.${customIdx}.checked`, !item.checked); else update(`therapy.${i}.checked`, !item.checked); }}
                    color="border-purple-400" />
                </div>
              );
            })}
          </div>

          {/* Housekeeping */}
          <div className="border-2 border-orange-300 rounded overflow-hidden">
            <SectionHeader color="bg-orange-200 text-orange-800">HOUSEKEEPING</SectionHeader>
            {[...form.housekeeping, ...form.housekeepingCustom].map((item, i) => {
              const isCustom = i >= form.housekeeping.length;
              const customIdx = i - form.housekeeping.length;
              return (
                <div key={i} className="flex items-center gap-2 px-2 py-1.5 border-t border-orange-100">
                  <div className="flex-1">
                    {isCustom ? (
                      <input type="text" value={item.label} onChange={e => update(`housekeepingCustom.${customIdx}.label`, e.target.value)}
                        placeholder="Custom..." className="text-[10px] w-full bg-transparent border-b border-gray-200 outline-none" />
                    ) : (
                      <span className="text-[10px] font-medium text-gray-600">{item.label}</span>
                    )}
                  </div>
                  <CheckboxSquare checked={item.checked}
                    onChange={() => { if (isCustom) update(`housekeepingCustom.${customIdx}.checked`, !item.checked); else update(`housekeeping.${i}.checked`, !item.checked); }}
                    color="border-orange-400" />
                </div>
              );
            })}
          </div>

          {/* Plans */}
          <div className="space-y-3">
            <div className="border-2 border-blue-300 rounded overflow-hidden">
              <SectionHeader color="bg-blue-200 text-blue-800">PLANS</SectionHeader>
              <div className="bg-blue-50 px-2 py-1 border-b border-blue-200">
                <span className="text-[10px] font-bold text-blue-700">APPOINTMENTS / CALLS</span>
              </div>
              {form.appointments.map((a, i) => (
                <div key={i} className="px-2 py-1 border-t border-blue-100">
                  <LineInput value={a} onChange={v => update(`appointments.${i}`, v)} placeholder="..." />
                </div>
              ))}
            </div>
            <div className="border-2 border-teal-300 rounded overflow-hidden">
              <div className="bg-teal-50 px-2 py-1">
                <span className="text-[10px] font-bold text-teal-700">PLANS FOR TOMORROW</span>
              </div>
              {form.plansForTomorrow.map((p, i) => (
                <div key={i} className="px-2 py-1 border-t border-teal-100">
                  <LineInput value={p} onChange={v => update(`plansForTomorrow.${i}`, v)} placeholder="..." />
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* MEDICATION + ACTIVITY + VITALS */}
        <div className="grid grid-cols-3 gap-3">
          <div className="border-2 border-cyan-300 rounded overflow-hidden">
            <div className="grid grid-cols-3 bg-cyan-100">
              <div className="col-span-1 text-center font-bold text-xs py-1.5 text-cyan-700">MEDICATION</div>
              <div className="text-center font-bold text-xs py-1.5 text-cyan-700 border-l border-cyan-300">DOSE</div>
              <div className="text-center font-bold text-xs py-1.5 text-cyan-700 border-l border-cyan-300">TIME</div>
            </div>
            {form.medications.map((med, i) => (
              <div key={i} className="grid grid-cols-3 border-t border-cyan-100">
                <div className="p-1 border-r border-cyan-100"><LineInput value={med.name} onChange={v => update(`medications.${i}.name`, v)} /></div>
                <div className="p-1 border-r border-cyan-100"><LineInput value={med.dose} onChange={v => update(`medications.${i}.dose`, v)} /></div>
                <div className="p-1"><LineInput value={med.time} onChange={v => update(`medications.${i}.time`, v)} type="time" /></div>
              </div>
            ))}
          </div>
          <div className="border-2 border-green-300 rounded overflow-hidden">
            <div className="grid grid-cols-2 bg-green-100">
              <div className="text-center font-bold text-xs py-1.5 text-green-700">PHYSICAL ACTIVITY</div>
              <div className="text-center font-bold text-xs py-1.5 text-green-700 border-l border-green-300">TIME</div>
            </div>
            {form.activities.map((act, i) => (
              <div key={i} className="grid grid-cols-2 border-t border-green-100">
                <div className="p-1 border-r border-green-100"><LineInput value={act.name} onChange={v => update(`activities.${i}.name`, v)} placeholder="Activity..." /></div>
                <div className="p-1"><LineInput value={act.time} onChange={v => update(`activities.${i}.time`, v)} type="time" /></div>
              </div>
            ))}
          </div>
          <div className="border-2 border-red-300 rounded overflow-hidden">
            <SectionHeader color="bg-red-400 text-white">VITALS</SectionHeader>
            {([
              ['BLOOD SUGAR', 'bloodSugar', 'mg/dL'],
              ['HEART RATE', 'heartRate', 'bpm'],
              ['BLOOD PRESSURE', 'bloodPressure', 'mmHg'],
              ['OXYGEN LEVEL', 'oxygenLevel', '%'],
              ['TEMPERATURE', 'temperature', '°F'],
            ] as [string, keyof VitalsEntry, string][]).map(([label, key, unit]) => (
              <div key={key} className="flex items-center border-t border-red-100 px-2 py-1">
                <span className="text-[9px] font-semibold text-gray-500 w-24 flex-shrink-0">{label}</span>
                <div className="flex-1 flex items-center gap-1">
                  <LineInput value={form.vitals[key]} onChange={v => update(`vitals.${key}`, v)} placeholder="—" />
                  <span className="text-[9px] text-gray-400 whitespace-nowrap">{unit}</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* NOTES + SUPPLIES */}
        <div className="grid grid-cols-3 gap-3">
          <div className="col-span-2 border-2 border-pink-300 rounded overflow-hidden">
            <SectionHeader color="bg-pink-200 text-pink-800">BEHAVIOR / HEALTH CONCERNS / NOTES</SectionHeader>
            <div className="p-2 space-y-1.5">
              {form.notes.map((n, i) => <LineInput key={i} value={n} onChange={v => update(`notes.${i}`, v)} placeholder="Add note..." />)}
            </div>
          </div>
          <div className="border-2 border-blue-300 rounded overflow-hidden">
            <SectionHeader color="bg-blue-200 text-blue-800">SUPPLIES NEEDED</SectionHeader>
            <div className="p-2 space-y-1.5">
              {form.supplies.map((s, i) => <LineInput key={i} value={s} onChange={v => update(`supplies.${i}`, v)} placeholder="Supply..." />)}
            </div>
          </div>
        </div>

        {/* Print footer */}
        <div className="hidden print:block text-center text-xs text-gray-400 mt-4 pt-2 border-t border-gray-200">
          Patient Daily Care Tracker — {form.patientName || 'Patient'} — {form.date || 'Date not set'}
        </div>
      </div>
    </div>
  );
}
