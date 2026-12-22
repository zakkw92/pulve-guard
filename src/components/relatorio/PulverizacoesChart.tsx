import {
	BarChart,
	Bar,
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
		<Card className="rounded-2xl flex-1 min-w-[280px]">
			<CardHeader className="pb-2">
				<CardTitle className="text-base font-semibold">
					Pulverizações por Cultura
				</CardTitle>
			</CardHeader>
			<CardContent className="chart-main">
				<ResponsiveContainer width="100%" height="100%">
					<BarChart
						data={data}
						margin={{
							top: 5,
							right: 10,
							bottom: 5,
							left: -15,
						}}
					>
						<XAxis dataKey="nome" tick={{ fontSize: 12 }} />
						<YAxis
							allowDecimals={false}
							tick={{ fontSize: 12 }}
						/>
						<Tooltip />
						<Bar dataKey="Total" radius={[6, 6, 0, 0]}>
							{data.map((entry, idx) => (
								<Cell key={idx} fill={entry.cor} />
							))}
						</Bar>
						<Bar
							dataKey="Concluídas"
							radius={[6, 6, 0, 0]}
							fill="hsl(142, 71%, 45%)"
							opacity={0.7}
						/>
					</BarChart>
				</ResponsiveContainer>
			</CardContent>
		</Card>
	);
}
