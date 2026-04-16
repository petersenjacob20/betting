"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

type BarPoint = { name: string; winRate: number };
type RoiPoint = { date: string; roi: number; clv: number };

export function PerformanceCharts({
  barDatasets,
  roiTimeline,
}: {
  barDatasets: BarPoint[][];
  roiTimeline: RoiPoint[];
}) {
  return (
    <>
      <div className="grid gap-6 lg:grid-cols-2">
        {barDatasets.map((dataset, i) => (
          <div key={i} className="h-80 rounded-xl border border-zinc-800 bg-zinc-900 p-3">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={dataset}>
                <CartesianGrid strokeDasharray="3 3" stroke="#27272a" />
                <XAxis dataKey="name" stroke="#a1a1aa" />
                <YAxis stroke="#a1a1aa" />
                <Tooltip />
                <Bar dataKey="winRate" fill="#10b981" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        ))}
      </div>
      <div className="h-96 rounded-xl border border-zinc-800 bg-zinc-900 p-3">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={roiTimeline}>
            <CartesianGrid strokeDasharray="3 3" stroke="#27272a" />
            <XAxis dataKey="date" stroke="#a1a1aa" />
            <YAxis stroke="#a1a1aa" />
            <Tooltip />
            <Legend />
            <Line type="monotone" dataKey="roi" stroke="#10b981" />
            <Line type="monotone" dataKey="clv" stroke="#f59e0b" />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </>
  );
}
