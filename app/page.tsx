'use client';

import { useEffect, useMemo, useState } from 'react';
import AttendanceChart from './components/AttendanceChart';

type Status = 'In Office' | 'Leave' | 'WFH' | 'Approved WFH' | '';
type DayCell = { date: string; weekday: number; status: Status; };

const WEEKDAY_LABELS = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];

function formatDate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}
function parseDate(s: string): Date {
  const [y,m,d] = s.split('-').map(Number);
  const dt = new Date(y, (m ?? 1) - 1, d ?? 1);
  dt.setHours(0,0,0,0);
  return dt;
}
function addDays(d: Date, days: number): Date {
  const nd = new Date(d);
  nd.setDate(nd.getDate() + days);
  nd.setHours(0,0,0,0);
  return nd;
}
function addMonths(d: Date, months: number): Date {
  const nd = new Date(d);
  nd.setMonth(nd.getMonth() + months);
  nd.setHours(0,0,0,0);
  return nd;
}
const isWeekend = (weekday: number) => weekday === 0 || weekday === 6;

// Map/JSON helpers
async function loadJSON(): Promise<Record<string, Status>> {
  const res = await fetch('/api/load');
  if (!res.ok) return {};
  return await res.json();
}
async function saveJSON(map: Record<string, Status>) {
  await fetch('/api/save', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(map),
  });
}

export default function Page() {
  const [map, setMap] = useState<Record<string, Status> | null>(null); // null until loaded
  const [saving, setSaving] = useState(false);

  // Load once
  useEffect(() => {
    loadJSON().then((m) => setMap(m || {}));
  }, []);

  // Debounced save on map change
  useEffect(() => {
    if (map === null) return;
    const id = setTimeout(() => {
      setSaving(true);
      saveJSON(map).finally(() => setSaving(false));
    }, 300);
    return () => clearTimeout(id);
  }, [map]);

  // Helper to get status (map or default)
  const getStatusFor = (date: string, weekday: number): Status => {
    const saved = map?.[date];
    if (saved) return saved;
    return isWeekend(weekday) ? 'Leave' : 'In Office';
  };

  // Build calendar range: last 12 weeks to next 6 months
  const calendarData: DayCell[] = useMemo(() => {
    if (map === null) return [];
    const today = new Date(); today.setHours(0,0,0,0);
    const start = addDays(today, -84);
    const end = addMonths(today, 6);
    const list: DayCell[] = [];
    for (let cur = new Date(start); cur <= end; cur = addDays(cur, 1)) {
      const weekday = cur.getDay();
      const date = formatDate(cur);
      const status: Status = getStatusFor(date, weekday);
      list.push({ date, weekday, status });
    }
    return list;
  }, [map]);

  // Group by month
  const months = useMemo(() => {
    const grouped: Record<string, DayCell[]> = {};
    for (const day of calendarData) {
      const dt = parseDate(day.date);
      const key = dt.toLocaleString('default', { month: 'long', year: 'numeric' });
      (grouped[key] ??= []).push(day);
    }
    for (const k of Object.keys(grouped)) {
      grouped[k].sort((a,b) => parseDate(a.date).getTime() - parseDate(b.date).getTime());
    }
    return grouped;
  }, [calendarData]);

  // Compute rolling 12-week (60 working day) attendance ending on target date
  const computeAttendanceForDate = (targetISO: string) => {
    const target = parseDate(targetISO);
    let counted = 0;
    let inOffice = 0, leave = 0, approvedWFH = 0;
    let cur = new Date(target);
    while (counted < 60) {
      const iso = formatDate(cur);
      const weekday = cur.getDay();
      if (!isWeekend(weekday)) {
        const status = getStatusFor(iso, weekday);
        if (status === 'In Office') inOffice++;
        else if (status === 'Leave') leave++;
        else if (status === 'Approved WFH') approvedWFH++;
        counted++;
      }
      cur = addDays(cur, -1);
    }
    const denom = Math.max(1, 60 - approvedWFH);
    const pct = ((inOffice + leave) / denom) * 100;
    return { inOffice, leave, approvedWFH, denom, pct: parseFloat(pct.toFixed(2)) };
  };

  // Build graph from TODAY -> next 6 months (live updates on map change)
  const graphData = useMemo(() => {
    if (calendarData.length === 0) return [];
    const today = new Date(); today.setHours(0,0,0,0);
    const end = addMonths(today, 6);
    const points: { 
      date: string; attendance: number; 
      inOffice: number; leave: number; approvedWFH: number; below: boolean;
    }[] = [];
    for (let cur = new Date(today); cur <= end; cur = addDays(cur, 1)) {
      const iso = formatDate(cur);
      const { inOffice, leave, approvedWFH, denom, pct } = computeAttendanceForDate(iso);
      points.push({ date: iso, attendance: pct, inOffice, leave, approvedWFH, below: pct < 80 });
    }
    return points;
  }, [calendarData]);

  const todaySummary = useMemo(() => {
    if (calendarData.length === 0) return { pct: 0 };
    const today = new Date(); today.setHours(0,0,0,0);
    return computeAttendanceForDate(formatDate(today));
  }, [calendarData]);

  function setStatus(date: string, status: Status) {
    setMap(prev => ({ ...(prev || {}), [date]: status }));
  }

  function renderMonthPanel(monthKey: string, days: DayCell[]) {
    // Compute leading blanks to align grid
    const first = days[0];
    const fd = parseDate(first.date);
    const firstOfMonth = new Date(fd.getFullYear(), fd.getMonth(), 1);
    const offset = firstOfMonth.getDay(); // 0..6

    const blanks = Array.from({ length: offset }, (_, i) => (
      <div key={monthKey + '-empty-' + i} className="cell empty-cell" aria-hidden="true" />
    ));

    return (
      <div key={monthKey} className="panel month">
        <h3>{monthKey}</h3>
        <div className="weekHeader">
          {WEEKDAY_LABELS.map(lbl => <div key={lbl}>{lbl}</div>)}
        </div>
        <div className="grid">
          {blanks}
          {days.map((d) => {
            const weekendClass = isWeekend(d.weekday) ? 'weekend' : '';
            const statusClass = d.status && d.status !== '' ? (
              d.status === 'In Office' ? 'status-in' :
              d.status === 'Leave' ? 'status-leave' :
              d.status === 'WFH' ? 'status-wfh' : 'status-awfh'
            ) : '';
            return (
              <div key={d.date} className={['cell', weekendClass, statusClass].filter(Boolean).join(' ')}>
                <div className="date">{d.date}</div>
                <div className="day">{WEEKDAY_LABELS[d.weekday]}</div>
                <select className="select" value={d.status} onChange={(e) => setStatus(d.date, e.target.value as Status)}>
                  <option value="In Office">In Office</option>
                  <option value="Leave">Leave</option>
                  <option value="WFH">WFH</option>
                  <option value="Approved WFH">Approved WFH</option>
                </select>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  if (map === null) {
    return <div className="container"><div className="panel">Loading data…</div></div>;
  }

  const firstBreach = graphData.find(p => p.below);
  const warningToday = (todaySummary as any).pct < 80;

  return (
    <div className="container">
      <div className="header">
        <div className="title">Attendance • Rolling 12 Weeks</div>
        <div className="badge">
          Graph: Today → Next 6 Months • 12-week window per point {saving ? ' • Saving…' : ''}
        </div>
      </div>

      <div className="panel">
        <div className="controls">
          <div><span className="bold">Today's attendance (rolling 12 weeks):</span> {(todaySummary as any).pct?.toFixed?.(2) ?? '0.00'}%</div>
          {warningToday ? (
            <div className="warning">⚠ Today is below 80% (policy not met).</div>
          ) : (
            <div className="success">✅ Today ≥ 80%.</div>
          )}
          {firstBreach && (
            <div className="warning">⚠ First projected breach below 80%: {firstBreach.date} — {firstBreach.attendance}%</div>
          )}
        </div>
        <hr className="sep" />
        <div className="small">
          Each point uses the last 12 weeks (60 working days) ending on that date. Weekdays default to In Office; weekends default to Leave.
          Editing any day (past/future) updates the graph instantly and persists to <code>data/attendance.json</code>.
        </div>
      </div>

      <AttendanceChart data={graphData as any} />

      {Object.entries(months).map(([k, days]) => renderMonthPanel(k, days))}

      <div className="footer">Local JSON persistence • No login • Ready for local use</div>
    </div>
  );
}
