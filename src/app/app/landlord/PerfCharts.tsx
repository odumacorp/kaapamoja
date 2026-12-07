"use client";

import { CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis, Bar, BarChart } from "recharts";

export type SeriesRow = { day: string; views: number; saves: number; inquiries: number };
export type OverviewRow = { name: string; views: number; saves: number; inquiries: number };

const C = { views: "#2BB5A0", saves: "#FFB38A", inquiries: "#8a73e6" };
const short = (d: string) => new Date(d).toLocaleDateString("en-KE", { day: "numeric", month: "short" });

export function SeriesChart({ data }: { data: SeriesRow[] }) {
  return (
    <div role="img" aria-label="Line chart of views, saves and inquiries over the last 30 days" className="h-64 w-full">
      <ResponsiveContainer>
        <LineChart data={data} margin={{ left: -20, right: 8, top: 8 }}>
          <CartesianGrid stroke="#ece9e1" vertical={false} />
          <XAxis dataKey="day" tickFormatter={short} tick={{ fontSize: 11 }} interval="preserveStartEnd" minTickGap={30} />
          <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
          <Tooltip labelFormatter={(l) => short(String(l))} />
          <Legend />
          <Line type="monotone" dataKey="views" name="Views" stroke={C.views} strokeWidth={2.5} dot={false} />
          <Line type="monotone" dataKey="saves" name="Saves" stroke={C.saves} strokeWidth={2.5} dot={false} />
          <Line type="monotone" dataKey="inquiries" name="Inquiries" stroke={C.inquiries} strokeWidth={2.5} dot={false} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

export function OverviewChart({ data }: { data: OverviewRow[] }) {
  return (
    <div role="img" aria-label="Bar chart comparing views, saves and inquiries for each unit" className="h-64 w-full">
      <ResponsiveContainer>
        <BarChart data={data} margin={{ left: -20, right: 8, top: 8 }}>
          <CartesianGrid stroke="#ece9e1" vertical={false} />
          <XAxis dataKey="name" tick={{ fontSize: 11 }} interval={0} />
          <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
          <Tooltip />
          <Legend />
          <Bar dataKey="views" name="Views" fill={C.views} radius={[6, 6, 0, 0]} />
          <Bar dataKey="saves" name="Saves" fill={C.saves} radius={[6, 6, 0, 0]} />
          <Bar dataKey="inquiries" name="Inquiries" fill={C.inquiries} radius={[6, 6, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
