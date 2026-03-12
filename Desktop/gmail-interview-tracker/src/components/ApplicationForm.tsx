import React, { useState, useEffect, KeyboardEvent } from 'react';
import { Application, ApplicationStatus, ALL_STATUSES, STATUS_LABELS } from '../types';

interface Props {
  initial?: Application | null;
  onSave: (app: Omit<Application, 'id' | 'lastUpdated'>) => void;
  onClose: () => void;
}

const EMPTY: Omit<Application, 'id' | 'lastUpdated'> = {
  company: '',
  role: '',
  status: 'applied',
  dateApplied: new Date().toISOString().slice(0, 10),
  interviewDates: [],
  notes: '',
  tags: [],
};

export function ApplicationForm({ initial, onSave, onClose }: Props) {
  const [form, setForm] = useState<Omit<Application, 'id' | 'lastUpdated'>>(
    initial
      ? {
          company: initial.company,
          role: initial.role,
          status: initial.status,
          dateApplied: initial.dateApplied,
          interviewDates: initial.interviewDates,
          sourceEmailId: initial.sourceEmailId,
          notes: initial.notes,
          tags: initial.tags,
        }
      : EMPTY
  );
  const [tagInput, setTagInput] = useState('');
  const [dateInput, setDateInput] = useState('');
  const [errors, setErrors] = useState<Partial<Record<keyof typeof form, string>>>({});

  useEffect(() => {
    // Focus first input on mount
    document.getElementById('form-company')?.focus();
  }, []);

  function set<K extends keyof typeof form>(key: K, value: (typeof form)[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => ({ ...prev, [key]: undefined }));
  }

  function validate(): boolean {
    const e: typeof errors = {};
    if (!form.company.trim()) e.company = 'Company is required';
    if (!form.role.trim()) e.role = 'Role is required';
    if (!form.dateApplied) e.dateApplied = 'Date is required';
    setErrors(e);
    return Object.keys(e).length === 0;
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (validate()) onSave(form);
  }

  function addTag(e?: KeyboardEvent<HTMLInputElement>) {
    if (e && e.key !== 'Enter') return;
    if (e) e.preventDefault();
    const tag = tagInput.trim().toLowerCase();
    if (tag && !form.tags.includes(tag)) {
      set('tags', [...form.tags, tag]);
    }
    setTagInput('');
  }

  function removeTag(tag: string) {
    set('tags', form.tags.filter((t) => t !== tag));
  }

  function addInterviewDate() {
    if (dateInput && !form.interviewDates.includes(dateInput)) {
      set('interviewDates', [...form.interviewDates, dateInput].sort());
    }
    setDateInput('');
  }

  function removeInterviewDate(d: string) {
    set('interviewDates', form.interviewDates.filter((x) => x !== d));
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b">
          <h2 className="text-lg font-semibold text-gray-900">
            {initial ? 'Edit Application' : 'Add Application'}
          </h2>
          <button
            onClick={onClose}
            className="p-2 rounded-lg hover:bg-gray-100 text-gray-500"
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="px-6 py-4 space-y-4">
          {/* Company */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Company <span className="text-red-500">*</span>
            </label>
            <input
              id="form-company"
              type="text"
              value={form.company}
              onChange={(e) => set('company', e.target.value)}
              className={`w-full px-3 py-2 border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 ${errors.company ? 'border-red-400' : 'border-gray-300'}`}
              placeholder="Google, Stripe, Acme Corp…"
            />
            {errors.company && <p className="text-xs text-red-500 mt-1">{errors.company}</p>}
          </div>

          {/* Role */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Role <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              value={form.role}
              onChange={(e) => set('role', e.target.value)}
              className={`w-full px-3 py-2 border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 ${errors.role ? 'border-red-400' : 'border-gray-300'}`}
              placeholder="Software Engineer, Product Manager…"
            />
            {errors.role && <p className="text-xs text-red-500 mt-1">{errors.role}</p>}
          </div>

          {/* Status + Date Applied row */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Status</label>
              <select
                value={form.status}
                onChange={(e) => set('status', e.target.value as ApplicationStatus)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                {ALL_STATUSES.map((s) => (
                  <option key={s} value={s}>{STATUS_LABELS[s]}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Date Applied <span className="text-red-500">*</span>
              </label>
              <input
                type="date"
                value={form.dateApplied}
                onChange={(e) => set('dateApplied', e.target.value)}
                className={`w-full px-3 py-2 border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 ${errors.dateApplied ? 'border-red-400' : 'border-gray-300'}`}
              />
            </div>
          </div>

          {/* Interview Dates */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Interview Dates</label>
            <div className="flex gap-2">
              <input
                type="date"
                value={dateInput}
                onChange={(e) => setDateInput(e.target.value)}
                className="flex-1 px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <button
                type="button"
                onClick={addInterviewDate}
                className="px-3 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-lg text-sm transition-colors"
              >
                Add
              </button>
            </div>
            {form.interviewDates.length > 0 && (
              <div className="flex flex-wrap gap-2 mt-2">
                {form.interviewDates.map((d) => (
                  <span
                    key={d}
                    className="flex items-center gap-1 px-2 py-1 bg-blue-50 text-blue-700 rounded-full text-xs"
                  >
                    {d}
                    <button type="button" onClick={() => removeInterviewDate(d)} className="hover:text-blue-900">
                      ×
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* Tags */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Tags</label>
            <div className="flex gap-2">
              <input
                type="text"
                value={tagInput}
                onChange={(e) => setTagInput(e.target.value)}
                onKeyDown={addTag}
                placeholder="remote, startup, faang… (Enter to add)"
                className="flex-1 px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <button
                type="button"
                onClick={() => addTag()}
                className="px-3 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-lg text-sm transition-colors"
              >
                Add
              </button>
            </div>
            {form.tags.length > 0 && (
              <div className="flex flex-wrap gap-2 mt-2">
                {form.tags.map((t) => (
                  <span
                    key={t}
                    className="flex items-center gap-1 px-2 py-1 bg-indigo-50 text-indigo-700 rounded-full text-xs"
                  >
                    #{t}
                    <button type="button" onClick={() => removeTag(t)} className="hover:text-indigo-900">
                      ×
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* Notes */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Notes</label>
            <textarea
              value={form.notes}
              onChange={(e) => set('notes', e.target.value)}
              rows={3}
              placeholder="Recruiter name, salary range, next steps…"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
            />
          </div>

          {/* Actions */}
          <div className="flex gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 text-sm font-medium transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 text-sm font-medium transition-colors"
            >
              {initial ? 'Save Changes' : 'Add Application'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
