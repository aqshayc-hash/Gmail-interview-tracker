import React from 'react';
import {
  DndContext,
  DragEndEvent,
  DragOverlay,
  DragStartEvent,
  PointerSensor,
  useSensor,
  useSensors,
  closestCorners,
} from '@dnd-kit/core';
import {
  SortableContext,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { Application, ApplicationStatus, ALL_STATUSES, STATUS_LABELS, STATUS_COLORS, FilterState } from '../../types';
import { useState, useMemo } from 'react';

interface Props {
  applications: Application[];
  filters: FilterState;
  onEdit: (app: Application) => void;
  onStatusChange: (id: string, status: ApplicationStatus) => void;
}

function KanbanCard({
  app,
  onEdit,
  isDragging,
}: {
  app: Application;
  onEdit: (app: Application) => void;
  isDragging?: boolean;
}) {
  const { attributes, listeners, setNodeRef, transform, transition } = useSortable({ id: app.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.4 : 1,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...attributes}
      {...listeners}
      className="bg-white rounded-lg border border-gray-200 p-3 shadow-sm cursor-grab active:cursor-grabbing hover:shadow-md transition-shadow"
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="font-medium text-gray-900 text-sm truncate">{app.company}</p>
          <p className="text-gray-500 text-xs truncate mt-0.5">{app.role}</p>
        </div>
        <button
          onPointerDown={(e) => e.stopPropagation()}
          onClick={() => onEdit(app)}
          className="p-1 rounded hover:bg-gray-100 text-gray-400 flex-shrink-0"
        >
          <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
              d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
          </svg>
        </button>
      </div>
      <div className="mt-2 flex items-center justify-between">
        <span className="text-xs text-gray-400">{formatDate(app.dateApplied)}</span>
        {app.tags.length > 0 && (
          <span className="text-xs px-1.5 py-0.5 bg-indigo-50 text-indigo-500 rounded-full">
            #{app.tags[0]}
            {app.tags.length > 1 && ` +${app.tags.length - 1}`}
          </span>
        )}
      </div>
      {app.interviewDates.length > 0 && (
        <div className="mt-1.5 text-xs text-blue-600 flex items-center gap-1">
          <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
              d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
          </svg>
          {app.interviewDates[0]}
        </div>
      )}
    </div>
  );
}

function KanbanColumn({
  status,
  apps,
  onEdit,
  activeId,
}: {
  status: ApplicationStatus;
  apps: Application[];
  onEdit: (app: Application) => void;
  activeId: string | null;
}) {
  const color = STATUS_COLORS[status];

  return (
    <div className="flex flex-col min-w-[220px] w-[220px] flex-shrink-0">
      {/* Column header */}
      <div className="flex items-center justify-between px-3 py-2 rounded-t-lg" style={{ backgroundColor: color + '15', borderBottom: `2px solid ${color}` }}>
        <span className="text-sm font-semibold" style={{ color }}>{STATUS_LABELS[status]}</span>
        <span className="text-xs px-1.5 py-0.5 rounded-full font-medium text-white" style={{ backgroundColor: color }}>
          {apps.length}
        </span>
      </div>

      {/* Drop zone */}
      <SortableContext items={apps.map((a) => a.id)} strategy={verticalListSortingStrategy}>
        <div className="flex-1 min-h-[60px] bg-gray-50 rounded-b-lg p-2 space-y-2">
          {apps.map((app) => (
            <KanbanCard
              key={app.id}
              app={app}
              onEdit={onEdit}
              isDragging={app.id === activeId}
            />
          ))}
          {apps.length === 0 && (
            <div className="h-16 flex items-center justify-center text-xs text-gray-300 border-2 border-dashed border-gray-200 rounded-lg">
              Drop here
            </div>
          )}
        </div>
      </SortableContext>
    </div>
  );
}

export function KanbanView({ applications, filters, onEdit, onStatusChange }: Props) {
  const [activeId, setActiveId] = useState<string | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } })
  );

  const filtered = useMemo(() => {
    return applications.filter((app) => {
      if (filters.status !== 'all' && app.status !== filters.status) return false;
      if (filters.company && app.company !== filters.company) return false;
      if (filters.tag && !app.tags.includes(filters.tag)) return false;
      if (filters.keyword) {
        const kw = filters.keyword.toLowerCase();
        if (
          !app.company.toLowerCase().includes(kw) &&
          !app.role.toLowerCase().includes(kw)
        )
          return false;
      }
      return true;
    });
  }, [applications, filters]);

  const byStatus = useMemo(() => {
    const map: Record<ApplicationStatus, Application[]> = {} as Record<ApplicationStatus, Application[]>;
    for (const s of ALL_STATUSES) map[s] = [];
    for (const app of filtered) map[app.status].push(app);
    return map;
  }, [filtered]);

  function handleDragStart(event: DragStartEvent) {
    setActiveId(String(event.active.id));
  }

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    setActiveId(null);
    if (!over) return;

    const overId = String(over.id);

    // Check if dropped over a column status or a card in another column
    const targetStatus = ALL_STATUSES.find((s) => s === overId);
    if (targetStatus) {
      onStatusChange(String(active.id), targetStatus);
      return;
    }

    // Dropped over a card — find that card's column
    const targetApp = applications.find((a) => a.id === overId);
    if (targetApp && targetApp.status !== applications.find((a) => a.id === active.id)?.status) {
      onStatusChange(String(active.id), targetApp.status);
    }
  }

  const activeApp = activeId ? applications.find((a) => a.id === activeId) : null;

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCorners}
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
    >
      <div className="flex gap-4 p-4 overflow-x-auto min-h-[calc(100vh-200px)]">
        {ALL_STATUSES.map((status) => (
          <KanbanColumn
            key={status}
            status={status}
            apps={byStatus[status]}
            onEdit={onEdit}
            activeId={activeId}
          />
        ))}
      </div>

      <DragOverlay>
        {activeApp && (
          <div className="bg-white rounded-lg border border-gray-300 p-3 shadow-xl rotate-2 w-[200px]">
            <p className="font-medium text-gray-900 text-sm truncate">{activeApp.company}</p>
            <p className="text-gray-500 text-xs truncate mt-0.5">{activeApp.role}</p>
          </div>
        )}
      </DragOverlay>
    </DndContext>
  );
}

function formatDate(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  } catch {
    return iso;
  }
}
