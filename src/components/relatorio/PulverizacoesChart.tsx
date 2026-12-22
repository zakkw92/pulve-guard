import {
	BarChart,
	Bar,
	CartesianGrid,
	XAxis,
	YAxis,
	Tooltip,
	ResponsiveContainer,
	Cell,
} from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface BarDataItem {
	nome: string;
	Total: number;
	Concluídas: number;
	cor: string;
}

interface Props {
	data: BarDataItem[];
}

export function PulverizacoesChart({ data }: Props) {
	return (
		<Card className="rounded-2xl shadow-sm">
			<CardHeader className="pb-2 flex flex-row flex-wrap items-center justify-between gap-2 space-y-0">
				<CardTitle className="text-base font-semibold">
					Pulverizações por cultura
				</CardTitle>
				<div className="chart-legend">
					<span>
						<span
							className="chart-legend__swatch"
							style={{ backgroundColor: "hsl(var(--primary))" }}
						/>
						Total
					</span>
					<span>
						<span
							className="chart-legend__swatch"
							style={{ backgroundColor: "hsl(var(--success))" }}
						/>
						Concluídas
					</span>
				</div>
			</CardHeader>
			<CardContent className="chart-main pt-2">
				<ResponsiveContainer width="100%" height="100%">
					<BarChart
						data={data}
						margin={{
							top: 8,
							right: 12,
							bottom: 4,
							left: -16,
						}}
					>
						<CartesianGrid
							strokeDasharray="3 3"
							vertical={false}
							stroke="hsl(var(--border))"
						/>
						<XAxis
							dataKey="nome"
							tick={{ fontSize: 12, fill: "hsl(var(--muted-foreground))" }}
							axisLine={false}
							tickLine={false}
						/>
						<YAxis
							allowDecimals={false}
							tick={{ fontSize: 12, fill: "hsl(var(--muted-foreground))" }}
							axisLine={false}
							tickLine={false}
						/>
						<Tooltip
							contentStyle={{
								backgroundColor: "hsl(var(--card))",
								borderColor: "hsl(var(--border))",
								borderRadius: "0.75rem",
								color: "hsl(var(--foreground))",
							}}
						/>
						<Bar dataKey="Total" radius={[6, 6, 0, 0]} maxBarSize={38}>
							{data.map((entry, idx) => (
								<Cell key={idx} fill={entry.cor} />
							))}
						</Bar>
						<Bar
							dataKey="Concluídas"
							radius={[6, 6, 0, 0]}
							maxBarSize={38}
							fill="hsl(var(--success))"
							opacity={0.85}
						/>
					</BarChart>
				</ResponsiveContainer>
			</CardContent>
		</Card>
	);
}
