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
	TrendingUp,
	FileText,
} from "lucide-react";
import {
	getPulverizacoes,
	getCulturas,
	type Pulverizacao,
	type Cultura,
} from "@/lib/db";
import { gerarPdfRelatorio } from "@/lib/pdfGenerator";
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
} from "recharts";
import { toast } from "sonner";
import "../styles/pages.css";
import "../styles/RelatoriosPage.css";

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
			const cor = c?.cor || "#2E7D32";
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

	const handleDownloadPDF = () => {
		gerarPdfRelatorio({
			startDate,
			endDate,
			pulverizacoes,
			culturas,
		});
	};

	if (loading) {
		return (
			<div className="page-loading">
				<div className="page-loading__spinner" />
			</div>
		);
	}

	return (
		<div className="space-y-6 flex items-center flex-col min-w-[75vw]">
			{/* Hero */}
			<div className="relatorio-hero">
				<div>
					<h2 className="relatorio-hero__title">Relatórios</h2>
					<p className="relatorio-hero__subtitle">
						Visão geral das operações agrícolas
					</p>
				</div>
				<div className="relatorio-hero__pickers flex flex-wrap items-center gap-2">
					<DatePicker
						label="De"
						date={startDate}
						onSelect={setStartDate}
					/>
					<span className="relatorio-hero__arrow">→</span>
					<DatePicker
						label="Até"
						date={endDate}
						onSelect={setEndDate}
					/>
					<Button
						variant="outline"
						className="bg-white/15 hover:bg-white/25 text-white border-white/30 gap-2 font-semibold transition-all"
						onClick={handleDownloadPDF}
					>
						<FileText className="h-4 w-4 text-white" />
						Baixar PDF
					</Button>
				</div>
			</div>

			{/* KPIs */}
			<div className="stat-grid">
				<StatCard
					icon={SprayCan}
					label="Pulverizações"
					value={total}
					color="primary"
				/>
				<StatCard
					icon={CheckCircle}
					label="Concluídas"
					value={concluidas}
					color="success"
				/>
				<StatCard
					icon={Clock}
					label="Pendentes"
					value={pendentes}
					color="warning"
				/>
				<StatCard
					icon={TrendingUp}
					label="Conclusão"
					value={`${taxaConclusao}%`}
					color="info"
				/>
			</div>

			{total === 0 ? (
				<Card className="p-2 rounded-2xl">
					<CardContent className="empty-state">
						<div className="empty-state__icon-wrap">
							<BarChart3 className="empty-state__icon" />
						</div>
						<p className="empty-state__title">
							Nenhum dado encontrado
						</p>
						<p className="empty-state__sub">
							Não existem pulverizações registradas para o período
							selecionado.
						</p>
					</CardContent>
				</Card>
			) : (
				<Card className="flex flex-wrap gap-5 bg-transparent border-none">
					{/* Bar Chart principal */}
					<Card className="rounded-2xl w-[200x]">
						<CardHeader className="pb-2">
							<CardTitle className="text-base font-semibold">
								Pulverizações por Cultura
							</CardTitle>
						</CardHeader>
						<CardContent className="chart-main">
							<ResponsiveContainer width="100%" height="100%">
								<BarChart
									data={barData}
									margin={{
										top: 5,
										right: 10,
										bottom: 5,
										left: -15,
									}}
								>
									<XAxis
										dataKey="nome"
										tick={{ fontSize: 12 }}
									/>
									<YAxis
										allowDecimals={false}
										tick={{ fontSize: 12 }}
									/>
									<Tooltip />
									<Bar dataKey="Total" radius={[6, 6, 0, 0]}>
										{barData.map((entry, idx) => (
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

					{/* Ranking de Culturas */}
					<Card className="rounded-2xl">
						<CardHeader className="pb-2">
							<CardTitle className="text-base font-semibold">
								Ranking de Culturas
							</CardTitle>
						</CardHeader>
						<CardContent className="space-y-4">
							{porCultura.map((c, idx) => {
								const pct =
									c.total > 0
										? Math.round(
												(c.concluidas / c.total) * 100,
											)
										: 0;
								return (
									<div key={idx} className="ranking-item">
										<div className="ranking-item__header">
											<div
												className="ranking-item__avatar"
												style={{
													backgroundColor: c.cor,
												}}
											>
												<SprayCan className="h-4 w-4 text-white" />
											</div>
											<span className="ranking-item__name">
												{c.nome}
											</span>
											<span className="ranking-item__pct">
												{pct}%
											</span>
										</div>
										<div className="ranking-item__bar-track">
											<div
												className="ranking-item__bar-fill"
												style={{
													width: `${pct}%`,
													backgroundColor: c.cor,
												}}
											/>
										</div>
										<div className="ranking-item__stats">
											<span>
												{c.concluidas} concluídas
											</span>
											<span>
												{c.total - c.concluidas}{" "}
												pendentes
											</span>
											<span>{c.total} total</span>
										</div>
									</div>
								);
							})}
						</CardContent>
					</Card>
				</Card>
			)}
		</div>
	);
}

function StatCard({
	icon: Icon,
	label,
	value,
	color,
}: {
	icon: React.ElementType;
	label: string;
	value: string | number;
	color: "primary" | "success" | "warning" | "info";
}) {
	return (
		<Card className="rounded-2xl shadow-sm hover:shadow-lg transition-all">
			<CardContent className="stat-card__content">
				<div
					className={cn(
						"stat-card__icon-wrap",
						`stat-card__icon-wrap--${color}`,
					)}
				>
					<Icon className="h-5 w-5" />
				</div>
				<p className="stat-card__value">{value}</p>
				<p className="stat-card__label">{label}</p>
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
					className="date-picker-btn text-white"
				>
					<CalendarIcon className="h-4 w-4 text-white" />
					<span className="date-picker-btn__label text-white">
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
