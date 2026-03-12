import React, { useMemo, useState } from 'react';
import { Calendar, dateFnsLocalizer, Event } from 'react-big-calendar';
import { format, parse, startOfWeek, getDay } from 'date-fns';
import { enUS } from 'date-fns/locale';
import 'react-big-calendar/lib/css/react-big-calendar.css';
import { Application, STATUS_COLORS } from '../../types';

const locales = { 'en-US': enUS };
const localizer = dateFnsLocalizer({
  format,
  parse,
  startOfWeek,
  getDay,
  locales,
});

interface CalendarEvent extends Event {
  resource: Application;
}

interface Props {
  applications: Application[];
}

export function CalendarView({ applications }: Props) {
  const [selected, setSelected] = useState<Application | null>(null);

  const events = useMemo<CalendarEvent[]>(() => {
    const result: CalendarEvent[] = [];
    for (const app of applications) {
      for (const date of app.interviewDates) {
        const d = new Date(date + 'T09:00:00');
        if (!isNaN(d.getTime())) {
          result.push({
            title: `${app.company} — ${app.role}`,
            start: d,
            end: new Date(d.getTime() + 60 * 60 * 1000), // 1 hour
            resource: app,
          });
        }
      }
    }
    return result;
  }, [applications]);

  function eventStyleGetter(event: CalendarEvent) {
    const color = STATUS_COLORS[event.resource.status];
    return {
      style: {
        backgroundColor: color,
        borderColor: color,
        color: '#fff',
        borderRadius: '4px',
        fontSize: '12px',
      },
    };
  }

  if (events.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-24 text-gray-400">
        <svg className="w-12 h-12 mb-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
            d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
        </svg>
        <p className="text-lg font-medium">No interview dates scheduled</p>
        <p className="text-sm mt-1">Add interview dates to your applications to see them here.</p>
      </div>
    );
  }

  return (
    <div className="p-4">
      <div style={{ height: 600 }}>
        <Calendar
          localizer={localizer}
          events={events}
          startAccessor="start"
          endAccessor="end"
          eventPropGetter={eventStyleGetter as any}
          onSelectEvent={(event) => setSelected((event as CalendarEvent).resource)}
          views={['month', 'week', 'agenda']}
          defaultView="month"
          popup
        />
      </div>

      {/* Detail popover */}
      {selected && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={() => setSelected(null)}>
          <div
            className="bg-white rounded-xl shadow-2xl w-full max-w-sm p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between mb-4">
              <div>
                <h3 className="font-semibold text-gray-900 text-lg">{selected.company}</h3>
                <p className="text-gray-500 text-sm">{selected.role}</p>
              </div>
              <button onClick={() => setSelected(null)} className="p-1.5 hover:bg-gray-100 rounded-lg">
                <svg className="w-5 h-5 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-gray-500">Status</span>
                <span
                  className="px-2 py-0.5 rounded-full text-xs font-medium text-white"
                  style={{ backgroundColor: STATUS_COLORS[selected.status] }}
                >
                  {selected.status.replace(/_/g, ' ')}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Applied</span>
                <span className="text-gray-700">{selected.dateApplied}</span>
              </div>
              {selected.interviewDates.length > 0 && (
                <div className="flex justify-between">
                  <span className="text-gray-500">Interviews</span>
                  <div className="text-right">
                    {selected.interviewDates.map((d) => (
                      <div key={d} className="text-blue-600">{d}</div>
                    ))}
                  </div>
                </div>
              )}
              {selected.notes && (
                <div>
                  <span className="text-gray-500">Notes</span>
                  <p className="text-gray-700 mt-1">{selected.notes}</p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
