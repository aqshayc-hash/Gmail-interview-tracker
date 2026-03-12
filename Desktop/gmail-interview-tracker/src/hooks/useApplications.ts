import { Application, ApplicationStatus } from '../types';
import { useApplicationContext } from '../contexts/ApplicationContext';

export function useApplications() {
  const { applications, dispatch } = useApplicationContext();

  function add(app: Omit<Application, 'id' | 'lastUpdated'>) {
    const newApp: Application = {
      ...app,
      id: crypto.randomUUID(),
      lastUpdated: new Date().toISOString(),
    };
    dispatch({ type: 'ADD', payload: newApp });
    return newApp;
  }

  function update(id: string, changes: Partial<Application>) {
    const existing = applications.find((a) => a.id === id);
    if (!existing) return;
    dispatch({
      type: 'UPDATE',
      payload: { ...existing, ...changes, id, lastUpdated: new Date().toISOString() },
    });
  }

  function remove(id: string) {
    dispatch({ type: 'DELETE', payload: id });
  }

  function bulkAdd(apps: Omit<Application, 'id' | 'lastUpdated'>[]) {
    const stamped: Application[] = apps.map((a) => ({
      ...a,
      id: crypto.randomUUID(),
      lastUpdated: new Date().toISOString(),
    }));
    dispatch({ type: 'BULK_ADD', payload: stamped });
  }

  function setAll(apps: Application[]) {
    dispatch({ type: 'SET_ALL', payload: apps });
  }

  function updateStatus(id: string, status: ApplicationStatus) {
    update(id, { status });
  }

  return { applications, add, update, remove, bulkAdd, setAll, updateStatus };
}
