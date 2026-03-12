import React from 'react';
import { FilterState, ApplicationStatus, ALL_STATUSES, STATUS_LABELS } from '../types';

interface Props {
  filters: FilterState;
  onChange: (filters: FilterState) => void;
  availableTags: string[];
  availableCompanies: string[];
}

export function FilterBar({ filters, onChange, availableTags, availableCompanies }: Props) {
  function set<K extends keyof FilterState>(key: K, value: FilterState[K]) {
    onChange({ ...filters, [key]: value });
  }

  function clearAll() {
    onChange({ status: 'all', company: '', tag: '', keyword: '' });
  }

  const hasActiveFilter =
    filters.status !== 'all' || filters.company || filters.tag || filters.keyword;

  return (
    <div className="flex flex-wrap gap-3 items-center p-4 bg-white border-b border-gray-200">
      {/* Keyword search */}
      <div className="relative">
        <svg
          className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400"
          fill="none" viewBox="0 0 24 24" stroke="currentColor"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
            d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
        </svg>
        <input
          type="text"
          placeholder="Search company, role, notes…"
          value={filters.keyword}
          onChange={(e) => set('keyword', e.target.value)}
          className="pl-9 pr-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 w-56"
        />
      </div>

      {/* Status filter */}
      <select
        value={filters.status}
        onChange={(e) => set('status', e.target.value as ApplicationStatus | 'all')}
        className="px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
      >
        <option value="all">All Statuses</option>
        {ALL_STATUSES.map((s) => (
          <option key={s} value={s}>{STATUS_LABELS[s]}</option>
        ))}
      </select>

      {/* Company filter */}
      {availableCompanies.length > 0 && (
        <select
          value={filters.company}
          onChange={(e) => set('company', e.target.value)}
          className="px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          <option value="">All Companies</option>
          {availableCompanies.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
      )}

      {/* Tag filter */}
      {availableTags.length > 0 && (
        <select
          value={filters.tag}
          onChange={(e) => set('tag', e.target.value)}
          className="px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          <option value="">All Tags</option>
          {availableTags.map((t) => (
            <option key={t} value={t}>{t}</option>
          ))}
        </select>
      )}

      {/* Clear filters */}
      {hasActiveFilter && (
        <button
          onClick={clearAll}
          className="px-3 py-2 text-sm text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-lg transition-colors"
        >
          Clear filters
        </button>
      )}
    </div>
  );
}
