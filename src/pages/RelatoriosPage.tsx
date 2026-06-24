import { useState, useMemo, useEffect, useCallback } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import { CalendarIcon, SprayCan, CheckCircle, Clock, BarChart3 } from "lucide-react";
import { getPulverizacoes, getCulturas, type Pulverizacao, type Cultura } from "@/lib/db";
import { format, parseISO, isWithinInterval, startOfMonth, endOfMonth } from "date-fns";
import { ptBR } from "date-fns/locale";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell, PieChart, Pie } from "recharts";
import { toast } from "sonner";
import "../styles/pages.css";
import "../styles/RelatoriosPage.css";

const CHART_COLORS = [
	"#1B5E20", "#2E7D32", "#388E3C", "#43A047", "#66BB6A", "#81C784",
	"#A5D6A7", "#0277BD", "#E65100", "#6A1B9A", "#AD1457", "#C62828",
];

export default function RelatoriosPage() {
	const [startDate, setStartDate] = useState<Date>(startOfMonth(new Date()));
	const [endDate, setEndDate] = useState<Date>(endOfMonth(new Date()));
	const [pulverizacoes, setPulverizacoes] = useState<Pulverizacao[]>([]);
	const [culturas, setCulturas] = useState<Cultura[]>([]);
	const [loading, setLoading] = useState(true);

	const load = useCallback(async () => {
		try {
			const [p, c] = await Promise.all([getPulverizacoes(), getCulturas()]);
			setPulverizacoes(p);
			setCulturas(c);
		} catch {
			toast.error("Erro ao carregar dados");
		} finally {
			setLoading(false);
		}
	}, []);

	useEffect(() => { load(); }, [load]);

	const filtered = useMemo(() => {
		return pulverizacoes.filter((i) => {
			const d = parseISO(i.data);
			return isWithinInterval(d, { start: startDate, end: endDate });
		});
	}, [pulverizacoes, startDate, endDate]);

	const total = filtered.length;
	const concluidas = filtered.filter((i) => i.concluida).length;
	const pendentes = total - concluidas;
	const taxaConclusao = total > 0 ? Math.round((concluidas / total) * 100) : 0;

	const porCultura = useMemo(() => {
		const map = new Map<string, { total: number; concluidas: number; nome: string; cor: string }>();
		filtered.forEach((i) => {
			const c = culturas.find((c) => c.id === i.cultura_id);
			const nome = c?.nome || "Desconhecida";
			const cor = c?.cor || "#999";
			if (!map.has(i.cultura_id)) map.set(i.cultura_id, { total: 0, concluidas: 0, nome, cor });
			const entry = map.get(i.cultura_id)!;
			entry.total++;
			if (i.concluida) entry.concluidas++;
		});
		return Array.from(map.values()).sort((a, b) => b.total - a.total);
	}, [filtered, culturas]);

	const barData = porCultura.map((c) => ({ nome: c.nome, Total: c.total, Concluídas: c.concluidas, cor: c.cor }));
	const pieData = porCultura.map((c, i) => ({ name: c.nome, value: c.total, fill: c.cor || CHART_COLORS[i % CHART_COLORS.length] }));

	if (loading) {
		return <div className="page-loading"><div className="page-loading__spinner" /></div>;
	}

	return (
		<div className="space-y-6">
			<Card>
				<CardContent className="periodo__content">
					<p className="periodo__label">Período</p>
					<div className="periodo__pickers">
						<DatePicker label="De" date={startDate} onSelect={setStartDate} />
						<DatePicker label="Até" date={endDate} onSelect={setEndDate} />
					</div>
				</CardContent>
			</Card>

			<div className="stat-grid">
				<StatCard icon={SprayCan} label="Total" value={total} />
				<StatCard icon={CheckCircle} label="Concluídas" value={concluidas} className="text-success" />
				<StatCard icon={Clock} label="Pendentes" value={pendentes} className="text-warning" />
				<StatCard icon={BarChart3} label="Taxa" value={`${taxaConclusao}%`} className="text-primary" />
			</div>

			{total === 0 ? (
				<Card>
					<CardContent className="empty-card__content">
						<BarChart3 className="empty-card__icon" />
						<p className="empty-card__text">Nenhuma pulverização no período selecionado</p>
					</CardContent>
				</Card>
			) : (
				<>
					<Card>
						<CardHeader className="pb-2">
							<CardTitle className="text-sm">Pulverizações por Cultura</CardTitle>
						</CardHeader>
						<CardContent className="chart-card__content">
							<ResponsiveContainer width="100%" height="100%">
								<BarChart data={barData} margin={{ top: 5, right: 5, bottom: 5, left: -15 }}>
									<XAxis dataKey="nome" tick={{ fontSize: 11 }} />
									<YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
									<Tooltip />
									<Bar dataKey="Total" radius={[4, 4, 0, 0]}>
										{barData.map((entry, idx) => <Cell key={idx} fill={entry.cor} />)}
									</Bar>
									<Bar dataKey="Concluídas" radius={[4, 4, 0, 0]} fill="hsl(142, 71%, 45%)" opacity={0.7} />
								</BarChart>
							</ResponsiveContainer>
						</CardContent>
					</Card>

					<Card>
						<CardHeader className="pb-2">
							<CardTitle className="text-sm">Distribuição por Cultura</CardTitle>
						</CardHeader>
						<CardContent className="chart-card__content--flex">
							<ResponsiveContainer width="50%" height="100%">
								<PieChart>
									<Pie data={pieData} dataKey="value" cx="50%" cy="50%" outerRadius={70} innerRadius={35}>
										{pieData.map((entry, idx) => <Cell key={idx} fill={entry.fill} />)}
									</Pie>
									<Tooltip />
								</PieChart>
							</ResponsiveContainer>
							<div className="pie-legend">
								{pieData.map((entry, idx) => (
									<div key={idx} className="pie-legend__item">
										<div className="pie-legend__dot" style={{ backgroundColor: entry.fill }} />
										<span className="pie-legend__name">{entry.name}</span>
										<span className="pie-legend__value">{entry.value}</span>
									</div>
								))}
							</div>
						</CardContent>
					</Card>

					<Card>
						<CardHeader className="pb-2">
							<CardTitle className="text-sm">Detalhes por Cultura</CardTitle>
						</CardHeader>
						<CardContent className="p-0">
							<div className="detail-table">
								{porCultura.map((c, idx) => (
									<div key={idx} className="detail-table__row">
										<div className="detail-table__avatar" style={{ backgroundColor: c.cor }}>
											<SprayCan className="detail-table__avatar-icon" />
										</div>
										<div className="detail-table__body">
											<p className="detail-table__name">{c.nome}</p>
											<p className="detail-table__sub">
												{c.concluidas}/{c.total} concluídas ({c.total > 0 ? Math.round((c.concluidas / c.total) * 100) : 0}%)
											</p>
										</div>
										<div className="detail-table__count">
											<p className="detail-table__count-value">{c.total}</p>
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

function StatCard({ icon: Icon, label, value, className }: { icon: React.ElementType; label: string; value: string | number; className?: string }) {
	return (
		<Card>
			<CardContent className="stat-card__content">
				<Icon className={cn("h-5 w-5 text-muted-foreground", className)} />
				<div>
					<p className="stat-card__label">{label}</p>
					<p className="stat-card__value">{value}</p>
				</div>
			</CardContent>
		</Card>
	);
}

function DatePicker({ label, date, onSelect }: { label: string; date: Date; onSelect: (d: Date) => void }) {
	return (
		<Popover>
			<PopoverTrigger asChild>
				<Button variant="outline" className="date-picker-btn">
					<CalendarIcon className="date-picker-btn__icon" />
					<span className="date-picker-btn__label">{label}:</span>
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
