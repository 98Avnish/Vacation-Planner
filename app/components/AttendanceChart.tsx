'use client';

import { LineChart, Line, XAxis, YAxis, Tooltip, CartesianGrid, ResponsiveContainer, ReferenceLine } from 'recharts';

type Point = { 
  date: string; 
  attendance: number; 
  inOffice: number; 
  leave: number; 
  approvedWFH: number;
  below: boolean;
};

function formatTick(dateStr: string) {
  const d = new Date(dateStr);
  const dd = String(d.getDate()).padStart(2, '0');
  const mon = d.toLocaleString('default', { month: 'short' });
  return `${dd}-${mon}`;
}

function CustomTooltip({ active, payload, label }: any) {
  if (active && payload && payload.length) {
    const p = payload[0].payload as Point;
    return (
      <div style={{ background:'#0f1115', border:'1px solid #2b313a', padding:8, borderRadius:8 }}>
        <div style={{ fontWeight:700, marginBottom:4 }}>{label}</div>
        <div>Attendance: {p.attendance}%</div>
        <div>In Office: {p.inOffice}</div>
        <div>Leave: {p.leave}</div>
        <div>Approved WFH: {p.approvedWFH}</div>
      </div>
    );
  }
  return null;
}

export default function AttendanceChart({ data }: { data: Point[] }) {
  return (
    <div className="panel">
      <div className="title" style={{ fontSize: 14, marginBottom: 8 }}>
        Rolling Attendance • Today → Next 6 Months (12-week window per day)
      </div>
      <div className="chartWrap">
        <ResponsiveContainer>
          <LineChart data={data} margin={{ top: 10, right: 20, left: 0, bottom: 30 }}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis
              dataKey="date"
              tickFormatter={formatTick}
              interval={6}
              angle={-35}
              textAnchor="end"
              height={50}
            />
            <YAxis domain={[0, 100]} />
            <Tooltip content={<CustomTooltip />} />
            <ReferenceLine y={80} stroke="#ff6b6b" strokeDasharray="4 4" />
            <Line 
              type="monotone" 
              dataKey="attendance" 
              stroke="#4ade80" 
              strokeWidth={2} 
              dot={false}
              isAnimationActive={false}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
      <div className="small">
        Each point uses the last 12 weeks (60 working days) ending on that date. Red line marks the 80% threshold.
      </div>
    </div>
  );
}
