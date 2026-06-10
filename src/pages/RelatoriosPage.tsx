import { useState, useMemo, useEffect, useCallback } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import {
	Popover,
	PopoverContent,
	PopoverTrigger,
} from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import {
	CalendarIcon,
	SprayCan,
	CheckCircle,
	Clock,
	BarChart3,
} from "lucide-react";
import {
	getPulverizacoes,
	getCulturas,
	type Pulverizacao,
	type Cultura,
} from "@/lib/db";
import {
	format,
	parseISO,
	isWithinInterval,
	startOfMonth,
	endOfMonth,
} from "date-fns";
import { ptBR } from "date-fns/locale";
import {
	BarChart,
	Bar,
	XAxis,
	YAxis,
	Tooltip,
	ResponsiveContainer,
	Cell,
	PieChart,
	Pie,
} from "recharts";
import { toast } from "sonner";

const CHART_COLORS = [
	"#1B5E20",
	"#2E7D32",
	"#388E3C",
	"#43A047",
	"#66BB6A",
	"#81C784",
	"#A5D6A7",
	"#0277BD",
	"#E65100",
	"#6A1B9A",
	"#AD1457",
	"#C62828",
];

export default function RelatoriosPage() {
	const [startDate, setStartDate] = useState<Date>(startOfMonth(new Date()));
	const [endDate, setEndDate] = useState<Date>(endOfMonth(new Date()));
	const [pulverizacoes, setPulverizacoes] = useState<Pulverizacao[]>([]);
	const [culturas, setCulturas] = useState<Cultura[]>([]);
	const [loading, setLoading] = useState(true);

	const load = useCallback(async () => {
		try {
			const [p, c] = await Promise.all([
				getPulverizacoes(),
				getCulturas(),
			]);
			setPulverizacoes(p);
			setCulturas(c);
		} catch {
			toast.error("Erro ao carregar dados");
		} finally {
			setLoading(false);
		}
	}, []);

	useEffect(() => {
		load();
	}, [load]);

	const filtered = useMemo(() => {
		return pulverizacoes.filter((i) => {
			const d = parseISO(i.data);
			return isWithinInterval(d, { start: startDate, end: endDate });
		});
	}, [pulverizacoes, startDate, endDate]);

	const total = filtered.length;
	const concluidas = filtered.filter((i) => i.concluida).length;
	const pendentes = total - concluidas;
	const taxaConclusao =
		total > 0 ? Math.round((concluidas / total) * 100) : 0;

	const porCultura = useMemo(() => {
		const map = new Map<
			string,
			{ total: number; concluidas: number; nome: string; cor: string }
		>();
		filtered.forEach((i) => {
			const c = culturas.find((c) => c.id === i.cultura_id);
			const nome = c?.nome || "Desconhecida";
			const cor = c?.cor || "#999";
			if (!map.has(i.cultura_id))
				map.set(i.cultura_id, { total: 0, concluidas: 0, nome, cor });
			const entry = map.get(i.cultura_id)!;
			entry.total++;
			if (i.concluida) entry.concluidas++;
		});
		return Array.from(map.values()).sort((a, b) => b.total - a.total);
	}, [filtered, culturas]);

	const barData = porCultura.map((c) => ({
		nome: c.nome,
		Total: c.total,
		Concluídas: c.concluidas,
		cor: c.cor,
	}));
	const pieData = porCultura.map((c, i) => ({
		name: c.nome,
		value: c.total,
		fill: c.cor || CHART_COLORS[i % CHART_COLORS.length],
	}));

	if (loading) {
		return (
			<div className="flex justify-center py-12">
				<div className="animate-spin h-8 w-8 border-4 border-primary border-t-transparent rounded-full" />
			</div>
		);
	}

	return (
		<div className="space-y-6">
			<Card>
				<CardContent className="p-4">
					<p className="text-sm font-semibold text-foreground mb-3">
						Período
					</p>
					<div className="flex gap-2 items-center flex-wrap">
						<DatePicker
							label="De"
							date={startDate}
							onSelect={setStartDate}
						/>
						<DatePicker
							label="Até"
							date={endDate}
							onSelect={setEndDate}
						/>
					</div>
				</CardContent>
			</Card>

			<div className="grid grid-cols-2 gap-3">
				<StatCard icon={SprayCan} label="Total" value={total} />
				<StatCard
					icon={CheckCircle}
					label="Concluídas"
					value={concluidas}
					className="text-success"
				/>
				<StatCard
					icon={Clock}
					label="Pendentes"
					value={pendentes}
					className="text-warning"
				/>
				<StatCard
					icon={BarChart3}
					label="Taxa"
					value={`${taxaConclusao}%`}
					className="text-primary"
				/>
			</div>

			{total === 0 ? (
				<Card>
					<CardContent className="py-8 text-center">
						<BarChart3 className="mx-auto h-10 w-10 text-muted-foreground/50 mb-2" />
						<p className="text-muted-foreground text-sm">
							Nenhuma pulverização no período selecionado
						</p>
					</CardContent>
				</Card>
			) : (
				<>
					<Card>
						<CardHeader className="pb-2">
							<CardTitle className="text-sm">
								Pulverizações por Cultura
							</CardTitle>
						</CardHeader>
						<CardContent className="h-56">
							<ResponsiveContainer width="100%" height="100%">
								<BarChart
									data={barData}
									margin={{
										top: 5,
										right: 5,
										bottom: 5,
										left: -15,
									}}
								>
									<XAxis
										dataKey="nome"
										tick={{ fontSize: 11 }}
									/>
									<YAxis
										allowDecimals={false}
										tick={{ fontSize: 11 }}
									/>
									<Tooltip />
									<Bar dataKey="Total" radius={[4, 4, 0, 0]}>
										{barData.map((entry, idx) => (
											<Cell key={idx} fill={entry.cor} />
										))}
									</Bar>
									<Bar
										dataKey="Concluídas"
										radius={[4, 4, 0, 0]}
										fill="hsl(142, 71%, 45%)"
										opacity={0.7}
									/>
								</BarChart>
							</ResponsiveContainer>
						</CardContent>
					</Card>

					<Card>
						<CardHeader className="pb-2">
							<CardTitle className="text-sm">
								Distribuição por Cultura
							</CardTitle>
						</CardHeader>
						<CardContent className="h-56 flex items-center">
							<ResponsiveContainer width="50%" height="100%">
								<PieChart>
									<Pie
										data={pieData}
										dataKey="value"
										cx="50%"
										cy="50%"
										outerRadius={70}
										innerRadius={35}
									>
										{pieData.map((entry, idx) => (
											<Cell key={idx} fill={entry.fill} />
										))}
									</Pie>
									<Tooltip />
								</PieChart>
							</ResponsiveContainer>
							<div className="flex-1 space-y-1.5">
								{pieData.map((entry, idx) => (
									<div
										key={idx}
										className="flex items-center gap-2 text-xs"
									>
										<div
											className="h-3 w-3 rounded-full shrink-0"
											style={{
												backgroundColor: entry.fill,
											}}
										/>
										<span className="text-foreground truncate">
											{entry.name}
										</span>
										<span className="text-muted-foreground ml-auto">
											{entry.value}
										</span>
									</div>
								))}
							</div>
						</CardContent>
					</Card>

					<Card>
						<CardHeader className="pb-2">
							<CardTitle className="text-sm">
								Detalhes por Cultura
							</CardTitle>
						</CardHeader>
						<CardContent className="p-0">
							<div className="divide-y divide-border">
								{porCultura.map((c, idx) => (
									<div
										key={idx}
										className="flex items-center gap-3 px-4 py-3"
									>
										<div
											className="h-8 w-8 rounded-full shrink-0 flex items-center justify-center"
											style={{ backgroundColor: c.cor }}
										>
											<SprayCan className="h-4 w-4 text-primary-foreground" />
										</div>
										<div className="flex-1 min-w-0">
											<p className="text-sm font-semibold text-foreground">
												{c.nome}
											</p>
											<p className="text-xs text-muted-foreground">
												{c.concluidas}/{c.total}{" "}
												concluídas (
												{c.total > 0
													? Math.round(
															(c.concluidas /
																c.total) *
																100,
														)
													: 0}
												%)
											</p>
										</div>
										<div className="text-right">
											<p className="text-lg font-bold text-foreground">
												{c.total}
											</p>
										</div>
									</div>
								))}
							</div>
						</CardContent>
					</Card>
				</>
			)}
		</div>
	);
}

function StatCard({
	icon: Icon,
	label,
	value,
	className,
}: {
	icon: React.ElementType;
	label: string;
	value: string | number;
	className?: string;
}) {
	return (
		<Card>
			<CardContent className="p-4 flex items-center gap-3">
				<Icon
					className={cn("h-5 w-5 text-muted-foreground", className)}
				/>
				<div>
					<p className="text-xs text-muted-foreground">{label}</p>
					<p className="text-xl font-bold text-foreground">{value}</p>
				</div>
			</CardContent>
		</Card>
	);
}

function DatePicker({
	label,
	date,
	onSelect,
}: {
	label: string;
	date: Date;
	onSelect: (d: Date) => void;
}) {
	return (
		<Popover>
			<PopoverTrigger asChild>
				<Button
					variant="outline"
					className="justify-start text-left font-normal gap-2 flex-1 min-w-[140px]"
				>
					<CalendarIcon className="h-4 w-4" />
					<span className="text-xs text-muted-foreground">
						{label}:
					</span>
					{format(date, "dd/MM/yyyy")}
				</Button>
			</PopoverTrigger>
			<PopoverContent className="w-auto p-0" align="start">
				<Calendar
					mode="single"
					selected={date}
					onSelect={(d) => d && onSelect(d)}
					locale={ptBR}
					initialFocus
					className={cn("p-3 pointer-events-auto")}
				/>
			</PopoverContent>
		</Popover>
	);
}
