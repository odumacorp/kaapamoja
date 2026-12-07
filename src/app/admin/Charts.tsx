"use client";

import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Legend, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { ReactNode } from "react";

export type Metrics = {
  kpis: { total_users: number; new_today: number; new_week: number; new_users: [number, number]; visits: [number, number]; active_listings: number; filled_listings: number; landlords: number; verified_users: number; messages: [number, number]; revenue: [number, number] };
  signups: { day: string; users: number }[]; traffic: { day: string; visits: number }[]; top_buttons: { name: string; clicks: number }[];
  by_area: { area: string; listings: number; avg_rent: number }[]; gender_pref: { name: string; value: number }[]; roles: { name: string; value: number }[];
  monthly_revenue: { month: string; revenue: number }[]; funnel: { inquiries: number; viewings: number; accepted: number };
};

const COLORS = ["#2BB5A0", "#FFB38A", "#8EC9F5", "#C7B8F5", "#F7D774"];
const short = (d: string) => new Date(d).toLocaleDateString("en-KE", { day: "numeric", month: "short" });
const GENDER: Record<string, string> = { any: "Anyone", women: "Women only", men: "Men only", mixed: "Mixed" };

function Card({ title, children, note }: { title: string; children: ReactNode; note?: string }) {
  return <section className="rounded-card border border-line bg-card p-4 shadow-soft"><h2 className="font-bold">{title}</h2>{note && <p className="text-xs text-muted">{note}</p>}<div className="mt-3 h-60">{children}</div></section>;
}
const axis = { tick: { fontSize: 11 } };

export function Charts({ m }: { m: Metrics }) {
  const conv = (a: number, b: number) => (b ? `${((a / b) * 100).toFixed(0)}%` : "–");
  return (
    <div className="mt-6 grid gap-4 lg:grid-cols-2">
      <Card title="Sign-ups over time"><ResponsiveContainer><AreaChart data={m.signups} margin={{ left: -20, right: 8 }}><CartesianGrid stroke="#ece9e1" vertical={false} /><XAxis dataKey="day" tickFormatter={short} {...axis} minTickGap={30} /><YAxis allowDecimals={false} {...axis} /><Tooltip labelFormatter={(l) => short(String(l))} /><Area dataKey="users" name="New users" stroke="#1D8A79" fill="#2BB5A0" fillOpacity={0.25} strokeWidth={2} /></AreaChart></ResponsiveContainer></Card>
      <Card title="Landing page traffic"><ResponsiveContainer><AreaChart data={m.traffic} margin={{ left: -20, right: 8 }}><CartesianGrid stroke="#ece9e1" vertical={false} /><XAxis dataKey="day" tickFormatter={short} {...axis} minTickGap={30} /><YAxis allowDecimals={false} {...axis} /><Tooltip labelFormatter={(l) => short(String(l))} /><Area dataKey="visits" name="Visits" stroke="#5aa6d9" fill="#8EC9F5" fillOpacity={0.3} strokeWidth={2} /></AreaChart></ResponsiveContainer></Card>
      <Card title="Top buttons clicked" note="Landing page, this period"><ResponsiveContainer><BarChart data={m.top_buttons} layout="vertical" margin={{ left: 40, right: 8 }}><CartesianGrid stroke="#ece9e1" horizontal={false} /><XAxis type="number" allowDecimals={false} {...axis} /><YAxis type="category" dataKey="name" width={130} {...axis} /><Tooltip /><Bar dataKey="clicks" name="Clicks" fill="#FFB38A" radius={[0, 6, 6, 0]} /></BarChart></ResponsiveContainer></Card>
      <Card title="Listings by area"><ResponsiveContainer><BarChart data={m.by_area} margin={{ left: -20, right: 8 }}><CartesianGrid stroke="#ece9e1" vertical={false} /><XAxis dataKey="area" {...axis} interval={0} angle={-30} textAnchor="end" height={60} /><YAxis allowDecimals={false} {...axis} /><Tooltip /><Bar dataKey="listings" name="Listings" fill="#2BB5A0" radius={[6, 6, 0, 0]} /></BarChart></ResponsiveContainer></Card>
      <Card title="Average rent per person, by area (KES)"><ResponsiveContainer><BarChart data={m.by_area} margin={{ left: -4, right: 8 }}><CartesianGrid stroke="#ece9e1" vertical={false} /><XAxis dataKey="area" {...axis} interval={0} angle={-30} textAnchor="end" height={60} /><YAxis {...axis} /><Tooltip formatter={(v) => `KES ${Number(v).toLocaleString("en-KE")}`} /><Bar dataKey="avg_rent" name="Average rent" fill="#C7B8F5" radius={[6, 6, 0, 0]} /></BarChart></ResponsiveContainer></Card>
      <Card title="Gender preference of listings"><ResponsiveContainer><PieChart><Pie data={m.gender_pref.map((g) => ({ ...g, name: GENDER[g.name] ?? g.name }))} dataKey="value" nameKey="name" innerRadius={50} outerRadius={85} paddingAngle={2}>{m.gender_pref.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}</Pie><Tooltip /><Legend /></PieChart></ResponsiveContainer></Card>
      <Card title="Hosts, seekers and landlords"><ResponsiveContainer><PieChart><Pie data={m.roles} dataKey="value" nameKey="name" innerRadius={50} outerRadius={85} paddingAngle={2}>{m.roles.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}</Pie><Tooltip /><Legend /></PieChart></ResponsiveContainer></Card>
      <Card title="Monthly boost revenue (KES)"><ResponsiveContainer><BarChart data={m.monthly_revenue} margin={{ left: -4, right: 8 }}><CartesianGrid stroke="#ece9e1" vertical={false} /><XAxis dataKey="month" {...axis} /><YAxis {...axis} /><Tooltip formatter={(v) => `KES ${Number(v).toLocaleString("en-KE")}`} /><Bar dataKey="revenue" name="Revenue" fill="#2BB5A0" radius={[6, 6, 0, 0]} /></BarChart></ResponsiveContainer></Card>
      <section className="rounded-card border border-line bg-card p-4 shadow-soft lg:col-span-2"><h2 className="font-bold">Inquiry to viewing</h2>
        <dl className="mt-3 grid grid-cols-3 gap-3 text-center">
          {[["Inquiries", m.funnel.inquiries, ""], ["Viewing requests", m.funnel.viewings, conv(m.funnel.viewings, m.funnel.inquiries)], ["Viewings accepted", m.funnel.accepted, conv(m.funnel.accepted, m.funnel.viewings)]].map(([k, v, c]) => <div key={k as string} className="rounded-2xl bg-background p-3"><dt className="text-xs font-bold text-muted">{k}</dt><dd className="font-display text-2xl font-extrabold">{v}</dd>{c && <dd className="text-xs text-primary-dark">{c}</dd>}</div>)}
        </dl></section>
    </div>
  );
}
