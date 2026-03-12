import React, { createContext, useContext, useReducer, useEffect, ReactNode } from 'react';
import { Application } from '../types';
import { loadApplications, saveApplications } from '../services/storageService';

// ─── Actions ────────────────────────────────────────────────────────────────

type Action =
  | { type: 'ADD'; payload: Application }
  | { type: 'UPDATE'; payload: Application }
  | { type: 'DELETE'; payload: string }
  | { type: 'BULK_ADD'; payload: Application[] }
  | { type: 'SET_ALL'; payload: Application[] };

// ─── Reducer ────────────────────────────────────────────────────────────────

function reducer(state: Application[], action: Action): Application[] {
  switch (action.type) {
    case 'ADD':
      return [action.payload, ...state];

    case 'UPDATE':
      return state.map((app) =>
        app.id === action.payload.id ? action.payload : app
      );

    case 'DELETE':
      return state.filter((app) => app.id !== action.payload);

    case 'BULK_ADD': {
      const existingIds = new Set(state.map((a) => a.id));
      const existingEmailIds = new Set(
        state.map((a) => a.sourceEmailId).filter(Boolean)
      );
      const newApps = action.payload.filter(
        (a) => !existingIds.has(a.id) && !existingEmailIds.has(a.sourceEmailId)
      );
      return newApps.length ? [...newApps, ...state] : state;
    }

    case 'SET_ALL':
      return action.payload;

    default:
      return state;
  }
}

// ─── Context ────────────────────────────────────────────────────────────────

interface ApplicationContextValue {
  applications: Application[];
  dispatch: React.Dispatch<Action>;
}

const ApplicationContext = createContext<ApplicationContextValue | null>(null);

export function ApplicationProvider({ children }: { children: ReactNode }) {
  const [applications, dispatch] = useReducer(reducer, [], loadApplications);

  // Persist on every state change
  useEffect(() => {
    saveApplications(applications);
  }, [applications]);

  return (
    <ApplicationContext.Provider value={{ applications, dispatch }}>
      {children}
    </ApplicationContext.Provider>
  );
}

export function useApplicationContext(): ApplicationContextValue {
  const ctx = useContext(ApplicationContext);
  if (!ctx) throw new Error('useApplicationContext must be used inside ApplicationProvider');
  return ctx;
}
