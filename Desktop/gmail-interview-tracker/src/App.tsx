import React, { useState, useMemo, lazy, Suspense } from 'react';
import { Application, ApplicationStatus, FilterState, ViewType } from './types';
import { useApplications } from './hooks/useApplications';
import { useGmailSync } from './hooks/useGmailSync';
import { exportToJSON, importFromJSON } from './services/storageService';
import { SAMPLE_APPLICATIONS } from './sampleData';
import { AuthButton } from './components/AuthButton';
import { SyncStatus } from './components/SyncStatus';
import { LoginScreen } from './components/LoginScreen';
import { FilterBar } from './components/FilterBar';
import { ApplicationForm } from './components/ApplicationForm';
import { TableView } from './components/views/TableView';

// Heavy views loaded on demand
const KanbanView = lazy(() => import('./components/views/KanbanView').then(m => ({ default: m.KanbanView })));
const CalendarView = lazy(() => import('./components/views/CalendarView').then(m => ({ default: m.CalendarView })));
const StatsView = lazy(() => import('./components/views/StatsView').then(m => ({ default: m.StatsView })));

function ViewLoader() {
  return (
    <div className="flex items-center justify-center py-24 text-gray-400 gap-3">
      <span className="w-5 h-5 border-2 border-gray-300 border-t-blue-500 rounded-full animate-spin" />
      Loading…
    </div>
  );
}

const TABS: { id: ViewType; label: string; icon: string }[] = [
  { id: 'table', label: 'Table', icon: '☰' },
  { id: 'kanban', label: 'Kanban', icon: '⬜' },
  { id: 'calendar', label: 'Calendar', icon: '📅' },
  { id: 'stats', label: 'Stats', icon: '📊' },
];

export default function App() {
  const { applications, add, update, remove, setAll, updateStatus } = useApplications();
  const syncState = useGmailSync();

  const [view, setView] = useState<ViewType>('table');
  const [filters, setFilters] = useState<FilterState>({
    status: 'all',
    company: '',
    tag: '',
    keyword: '',
  });
  const [editingApp, setEditingApp] = useState<Application | null | undefined>(undefined);
  // undefined = closed, null = new, Application = editing

  const availableTags = useMemo(
    () => [...new Set(applications.flatMap((a) => a.tags))].sort(),
    [applications]
  );

  const availableCompanies = useMemo(
    () => [...new Set(applications.map((a) => a.company))].sort(),
    [applications]
  );

  function handleSave(data: Omit<Application, 'id' | 'lastUpdated'>) {
    if (editingApp) {
      update(editingApp.id, data);
    } else {
      add(data);
    }
    setEditingApp(undefined);
  }

  function handleImport(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    importFromJSON(file)
      .then(setAll)
      .catch((err) => alert(`Import failed: ${err.message}`));
    e.target.value = '';
  }

  function loadSampleData() {
    if (applications.length > 0 && !confirm('Replace current data with sample data?')) return;
    setAll(SAMPLE_APPLICATIONS);
  }

  if (!syncState.isSignedIn) {
    return (
      <LoginScreen
        onSignIn={syncState.signIn}
        isLoading={syncState.isSyncing}
        isReady={syncState.isGoogleReady}
        error={syncState.syncError}
      />
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      {/* Top nav */}
      <header className="bg-white border-b border-gray-200 sticky top-0 z-10">
        <div className="max-w-screen-xl mx-auto px-4 py-3 flex items-center gap-4">
          {/* Logo */}
          <div className="flex items-center gap-2 flex-shrink-0">
            <span className="text-xl">📬</span>
            <span className="font-bold text-gray-900 text-lg hidden sm:inline">
              Interview Tracker
            </span>
          </div>

          {/* Tabs */}
          <nav className="flex gap-1 flex-1 justify-center">
            {TABS.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setView(tab.id)}
                className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors flex items-center gap-1.5 ${
                  view === tab.id
                    ? 'bg-blue-600 text-white'
                    : 'text-gray-600 hover:bg-gray-100'
                }`}
              >
                <span className="hidden sm:inline">{tab.icon}</span>
                {tab.label}
              </button>
            ))}
          </nav>

          {/* Actions */}
          <div className="flex items-center gap-2 flex-shrink-0">
            <SyncStatus syncState={syncState} />

            {/* Add button */}
            <button
              onClick={() => setEditingApp(null)}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 transition-colors"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
              </svg>
              <span className="hidden sm:inline">Add</span>
            </button>

            {/* Export */}
            <button
              onClick={() => exportToJSON(applications)}
              title="Export JSON"
              className="p-2 text-gray-500 hover:bg-gray-100 rounded-lg transition-colors"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                  d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
              </svg>
            </button>

            {/* Import */}
            <label title="Import JSON" className="p-2 text-gray-500 hover:bg-gray-100 rounded-lg transition-colors cursor-pointer">
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                  d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
              </svg>
              <input type="file" accept=".json" onChange={handleImport} className="sr-only" />
            </label>

            <AuthButton syncState={syncState} />
          </div>
        </div>
      </header>

      {/* Filter bar (hidden on stats & calendar) */}
      {(view === 'table' || view === 'kanban') && (
        <FilterBar
          filters={filters}
          onChange={setFilters}
          availableTags={availableTags}
          availableCompanies={availableCompanies}
        />
      )}

      {/* Main content */}
      <main className="flex-1 max-w-screen-xl mx-auto w-full">
        {applications.length === 0 && (
          <div className="flex flex-col items-center justify-center py-20 text-gray-400">
            <span className="text-5xl mb-4">📬</span>
            <p className="text-xl font-medium text-gray-600">No applications yet</p>
            <p className="text-sm mt-2 mb-6">Add your first application or load sample data.</p>
            <div className="flex gap-3">
              <button
                onClick={() => setEditingApp(null)}
                className="px-5 py-2.5 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700"
              >
                Add Application
              </button>
              <button
                onClick={loadSampleData}
                className="px-5 py-2.5 border border-gray-300 text-gray-600 rounded-lg text-sm font-medium hover:bg-gray-50"
              >
                Load Sample Data
              </button>
            </div>
          </div>
        )}

        {applications.length > 0 && (
          <>
            {view === 'table' && (
              <TableView
                applications={applications}
                filters={filters}
                onEdit={setEditingApp}
                onDelete={remove}
                onStatusChange={updateStatus}
              />
            )}
            <Suspense fallback={<ViewLoader />}>
              {view === 'kanban' && (
                <KanbanView
                  applications={applications}
                  filters={filters}
                  onEdit={setEditingApp}
                  onStatusChange={updateStatus}
                />
              )}
              {view === 'calendar' && (
                <CalendarView applications={applications} />
              )}
              {view === 'stats' && (
                <StatsView applications={applications} />
              )}
            </Suspense>
          </>
        )}
      </main>

      {/* Create/Edit modal */}
      {editingApp !== undefined && (
        <ApplicationForm
          initial={editingApp}
          onSave={handleSave}
          onClose={() => setEditingApp(undefined)}
        />
      )}
    </div>
  );
}
