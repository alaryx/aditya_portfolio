"use client";

import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

import type { AnalyticsSummary } from "@/lib/services/analytics";

const shortDate = (iso: string) => new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });

/** Page views per day. Rendered only when real events exist. */
export function ViewsChart({ data }: { data: AnalyticsSummary["daily"] }) {
  const total = data.reduce((n, d) => n + d.views, 0);
  return (
    <figure>
      <div className="h-56 w-full" role="img" aria-label={`Page views per day over ${data.length} days, ${total} in total.`}>
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
            <defs>
              <linearGradient id="viewsFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#4F7DFF" stopOpacity={0.35} />
                <stop offset="100%" stopColor="#4F7DFF" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid stroke="#252735" strokeDasharray="3 3" vertical={false} />
            <XAxis dataKey="date" tickFormatter={shortDate} tick={{ fill: "#71717A", fontSize: 11 }} axisLine={false} tickLine={false} minTickGap={24} />
            <YAxis allowDecimals={false} tick={{ fill: "#71717A", fontSize: 11 }} axisLine={false} tickLine={false} width={40} />
            <Tooltip
              contentStyle={{ background: "#1B1E29", border: "1px solid #3A4054", borderRadius: 8, fontSize: 12 }}
              labelStyle={{ color: "#A1A1AA" }}
              itemStyle={{ color: "#F4F4F5" }}
              labelFormatter={(v) => shortDate(String(v))}
              formatter={(v) => [String(v), "Page views"]}
            />
            <Area type="monotone" dataKey="views" stroke="#4F7DFF" strokeWidth={2} fill="url(#viewsFill)" />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </figure>
  );
}
