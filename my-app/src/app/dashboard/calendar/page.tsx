'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { StatusBadge } from '@/components/crm/DataTableHelpers';

interface CalendarEvent {
  id: string;
  title: string;
  due_date: string;
  due_time: string | null;
  follow_up_type: string;
  status: string;
  lead_name: string | null;
}

export default function CalendarPage() {
  const [mode, setMode] = useState<'month' | 'week' | 'day'>('month');
  const [cursor, setCursor] = useState(new Date());
  const [events, setEvents] = useState<CalendarEvent[]>([]);

  const load = useCallback(async () => {
    const res = await fetch('/api/crm/follow-ups?view=all');
    if (res.ok) {
      const d = await res.json();
      setEvents(d.items || []);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const year = cursor.getFullYear();
  const month = cursor.getMonth();
  const todayStr = new Date().toISOString().slice(0, 10);

  const shift = (dir: number) => {
    const d = new Date(cursor);
    if (mode === 'month') d.setMonth(d.getMonth() + dir);
    else if (mode === 'week') d.setDate(d.getDate() + dir * 7);
    else d.setDate(d.getDate() + dir);
    setCursor(d);
  };

  const monthDays = () => {
    const total = new Date(year, month + 1, 0).getDate();
    const first = new Date(year, month, 1).getDay();
    const cells: Array<{ date: string | null; day: number | null }> = [];
    for (let i = 0; i < first; i++) cells.push({ date: null, day: null });
    for (let d = 1; d <= total; d++) {
      const iso = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      cells.push({ date: iso, day: d });
    }
    return cells;
  };

  const weekDates = () => {
    const start = new Date(cursor);
    start.setDate(cursor.getDate() - cursor.getDay());
    return Array.from({ length: 7 }).map((_, i) => {
      const d = new Date(start);
      d.setDate(start.getDate() + i);
      return d.toISOString().slice(0, 10);
    });
  };

  const cursorIso = cursor.toISOString().slice(0, 10);

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-slate-900">Calendar</h1>
          <p className="text-xs text-slate-500 mt-0.5">Daily, weekly, and monthly schedule of consultations & follow-ups.</p>
        </div>

        <div className="flex items-center gap-2">
          <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5 text-xs">
            {(['day', 'week', 'month'] as const).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setMode(m)}
                className={`px-3 py-1 rounded-md capitalize font-medium ${
                  mode === m ? 'bg-slate-900 text-white' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {m}
              </button>
            ))}
          </div>

          <div className="inline-flex items-center gap-1">
            <button type="button" onClick={() => shift(-1)} className="p-1.5 rounded-lg border border-slate-200 bg-white">
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button type="button" onClick={() => setCursor(new Date())} className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-medium">
              Today
            </button>
            <button type="button" onClick={() => shift(1)} className="p-1.5 rounded-lg border border-slate-200 bg-white">
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-4">
        <h2 className="text-sm font-semibold text-slate-900 mb-3">
          {mode === 'day'
            ? cursor.toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
            : cursor.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })}
        </h2>

        {mode === 'month' && (
          <div className="grid grid-cols-7 gap-1.5">
            {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
              <div key={d} className="text-[11px] font-semibold text-slate-400 text-center py-1">{d}</div>
            ))}
            {monthDays().map((cell, i) => {
              const dayEvents = cell.date ? events.filter((e) => e.due_date === cell.date) : [];
              return (
                <div
                  key={i}
                  className={`min-h-[84px] rounded-lg border p-1.5 text-xs ${
                    cell.date === todayStr
                      ? 'border-blue-400 bg-blue-50/40'
                      : cell.date
                      ? 'border-slate-100 bg-white'
                      : 'border-transparent bg-slate-50/40'
                  }`}
                >
                  {cell.day && <p className="text-[11px] font-semibold text-slate-700 mb-1">{cell.day}</p>}
                  <div className="space-y-1">
                    {dayEvents.slice(0, 2).map((ev) => (
                      <div key={ev.id} className="rounded bg-blue-50 border border-blue-100 px-1.5 py-0.5 text-[10px] text-blue-800 truncate">
                        {ev.due_time || ''} {ev.title}
                      </div>
                    ))}
                    {dayEvents.length > 2 && (
                      <p className="text-[10px] text-slate-400">+{dayEvents.length - 2} more</p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {mode === 'week' && (
          <div className="grid grid-cols-1 md:grid-cols-7 gap-2">
            {weekDates().map((iso) => {
              const dayEvents = events.filter((e) => e.due_date === iso);
              return (
                <div key={iso} className={`rounded-lg border p-2.5 min-h-[160px] ${iso === todayStr ? 'border-blue-400 bg-blue-50/30' : 'border-slate-200'}`}>
                  <p className="text-xs font-semibold text-slate-800 mb-2">{iso}</p>
                  <div className="space-y-1.5">
                    {dayEvents.length === 0 ? (
                      <p className="text-[11px] text-slate-400">No items</p>
                    ) : (
                      dayEvents.map((ev) => (
                        <div key={ev.id} className="rounded-md border border-slate-200 bg-white p-2 text-[11px]">
                          <p className="font-medium text-slate-900 truncate">{ev.title}</p>
                          <p className="text-slate-500">{ev.due_time || ''} • {ev.follow_up_type}</p>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {mode === 'day' && (
          <div className="space-y-2">
            {events.filter((e) => e.due_date === cursorIso).length === 0 ? (
              <p className="text-xs text-slate-400 py-8 text-center">No follow-ups or consultations scheduled for {cursorIso}.</p>
            ) : (
              events
                .filter((e) => e.due_date === cursorIso)
                .map((ev) => (
                  <div key={ev.id} className="flex items-center justify-between rounded-lg border border-slate-200 p-3 text-xs">
                    <div>
                      <p className="font-medium text-slate-900">{ev.title}</p>
                      <p className="text-[11px] text-slate-500">{ev.due_time || 'All day'} • {ev.follow_up_type} {ev.lead_name ? `• ${ev.lead_name}` : ''}</p>
                    </div>
                    <StatusBadge value={ev.status} />
                  </div>
                ))
            )}
          </div>
        )}
      </div>
    </div>
  );
}
