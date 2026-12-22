import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

const dm = (d: string) => `${d.slice(8, 10)}/${d.slice(5, 7)}`;
const longDate = (d: string) =>
  new Date(d + "T12:00:00").toLocaleDateString("pt-BR", { weekday: "short", day: "2-digit", month: "short" });

function Tip({ active, payload }: { active?: boolean; payload?: { payload: { date: string; n: number } }[] }) {
  if (!active || !payload?.length) return null;
  const p = payload[0].payload;
  return (
    <div className="chart-tip">
      <div className="muted">{longDate(p.date)}</div>
      <b>{p.n}</b> {p.n === 1 ? "lead contatado" : "leads contatados"}
    </div>
  );
}

/** Contacts per day — one series, brand color, 4px rounded caps, hover tooltip. */
export function DailyColumns({ data }: { data: { date: string; n: number }[] }) {
  return (
    <div style={{ width: "100%", height: 230 }}>
      <ResponsiveContainer>
        <BarChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: -18 }} barCategoryGap={2}>
          <CartesianGrid vertical={false} stroke="#eeeae2" />
          <XAxis dataKey="date" tickFormatter={dm} interval={Math.max(0, Math.ceil(data.length / 8) - 1)}
            tick={{ fontSize: 11.5, fill: "#6b7280" }} tickLine={false} axisLine={{ stroke: "#e6e2d8" }} />
          <YAxis allowDecimals={false} tick={{ fontSize: 11.5, fill: "#6b7280" }} tickLine={false} axisLine={false} width={44} />
          <Tooltip content={<Tip />} cursor={{ fill: "rgba(232,116,59,.08)" }} />
          <Bar dataKey="n" fill="#e8743b" radius={[4, 4, 0, 0]} maxBarSize={24} isAnimationActive={false} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
