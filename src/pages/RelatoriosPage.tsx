import { useState, useEffect, useCallback, useMemo, lazy, Suspense } from "react";
import {
	SprayCan,
	CheckCircle,
	Clock,
	TrendingUp,
	Sparkles,
	Loader2,
	AlertTriangle,
} from "lucide-react";
import {
	getPulverizacoes,
	getCulturas,
	getProdutos,
	type Pulverizacao,
	type Cultura,
	type ProdutoEstoque,
} from "@/lib/db";
import { api } from "@/services/api";
import {
	startOfMonth,
	endOfMonth,
	format,
} from "date-fns";
import { toast } from "sonner";
import { useRelatorioData } from "@/hooks/useRelatorioData";
import { RelatorioHeader } from "@/components/relatorio/RelatorioHeader";
import { StatCard } from "@/components/relatorio/StatCard";
import { EmptyState } from "@/components/relatorio/EmptyState";
const PulverizacoesChart = lazy(() =>
	import("@/components/relatorio/PulverizacoesChart").then((m) => ({
		default: m.PulverizacoesChart,
	})),
);
import { RankingCulturas } from "@/components/relatorio/RankingCulturas";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import "../styles/pages.css";
import "../styles/RelatoriosPage.css";

export default function RelatoriosPage() {
	const [startDate, setStartDate] = useState<Date>(startOfMonth(new Date()));
	const [endDate, setEndDate] = useState<Date>(endOfMonth(new Date()));
	const [pulverizacoes, setPulverizacoes] = useState<Pulverizacao[]>([]);
	const [culturas, setCulturas] = useState<Cultura[]>([]);
	const [produtos, setProdutos] = useState<ProdutoEstoque[]>([]);
	const [loading, setLoading] = useState(true);
	const [diagnosticoIa, setDiagnosticoIa] = useState<string | null>(null);
	const [iaLoading, setIaLoading] = useState(false);

	const load = useCallback(async () => {
		try {
			const [p, c, prod] = await Promise.all([
				getPulverizacoes(),
				getCulturas(),
				getProdutos().catch(() => [] as ProdutoEstoque[]),
			]);
			setPulverizacoes(p);
			setCulturas(c);
			setProdutos(prod);
		} catch {
			toast.error("Erro ao carregar dados");
		} finally {
			setLoading(false);
		}
	}, []);

	useEffect(() => {
		load();
	}, [load]);

	const { filtered, total, concluidas, pendentes, taxaConclusao, porCultura, barData } =
		useRelatorioData(pulverizacoes, culturas, startDate, endDate);

	const estoqueAlerta = useMemo(
		() => produtos.filter((p) => p.quantidade_atual <= p.estoque_minimo),
		[produtos],
	);

	const pendentesPorProduto = useMemo(() => {
		const counts = new Map<string, number>();
		filtered
			.filter((op) => !op.concluida && op.produto)
			.forEach((op) => {
				counts.set(op.produto, (counts.get(op.produto) ?? 0) + 1);
			});
		return Array.from(counts.entries())
			.map(([produto, quantidadeOperacoes]) => ({ produto, quantidadeOperacoes }))
			.sort((a, b) => b.quantidadeOperacoes - a.quantidadeOperacoes);
	}, [filtered]);

	useEffect(() => {
		setDiagnosticoIa(null);
	}, [startDate, endDate]);

	const handleGerarDiagnostico = async () => {
		setIaLoading(true);
		try {
			const periodo = `${format(startDate, "dd/MM/yyyy")} a ${format(endDate, "dd/MM/yyyy")}`;
			const res = await api.post<{ diagnostico: string }>("/ia/relatorio", {
				periodo,
				total,
				concluidas,
				pendentes,
				taxaConclusao,
				porCultura: porCultura.map((c) => ({
					nome: c.nome,
					total: c.total,
					concluidas: c.concluidas,
				})),
				estoqueAlerta: estoqueAlerta.map((p) => ({
					nome: p.nome,
					quantidade_atual: p.quantidade_atual,
					estoque_minimo: p.estoque_minimo,
					unidade: p.unidade,
				})),
				pendentesPorProduto,
			});
			setDiagnosticoIa(res.diagnostico);
		} catch (err: unknown) {
			toast.error(
				(err as Error).message || "Não foi possível gerar o diagnóstico com IA",
			);
		} finally {
			setIaLoading(false);
		}
	};

	const handleDownloadPDF = async () => {
		const { gerarPdfRelatorio } = await import("@/lib/pdfGenerator");
		gerarPdfRelatorio({
			startDate,
			endDate,
			pulverizacoes,
			culturas,
			diagnosticoIa: diagnosticoIa ?? undefined,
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
		<div className="relatorios-shell">
			<RelatorioHeader
				startDate={startDate}
				endDate={endDate}
				onStartDateChange={setStartDate}
				onEndDateChange={setEndDate}
				onDownloadPDF={handleDownloadPDF}
			/>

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
					label="Taxa de conclusão"
					value={`${taxaConclusao}%`}
					color="info"
					progress={taxaConclusao}
				/>
			</div>

			<Card className="relatorio-ai-card">
				<CardContent className="p-4 sm:p-5 space-y-3">
					<div className="flex flex-wrap items-center justify-between gap-2">
						<div className="flex flex-wrap items-center gap-2">
							<Sparkles className="h-4 w-4 text-primary shrink-0" aria-hidden="true" />
							<h3 className="text-sm font-semibold text-foreground">
								Diagnóstico executivo com IA
							</h3>
							{estoqueAlerta.length > 0 && (
								<span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2.5 py-0.5 text-xs font-semibold text-amber-800 dark:text-amber-300">
									<AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
									{estoqueAlerta.length} insumo(s) em alerta
								</span>
							)}
						</div>
						<Button
							size="sm"
							onClick={handleGerarDiagnostico}
							disabled={iaLoading || (total === 0 && estoqueAlerta.length === 0)}
							className="gap-1.5"
						>
							{iaLoading ? (
								<Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
							) : (
								<Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
							)}
							{iaLoading
								? "Analisando..."
								: diagnosticoIa
									? "Atualizar diagnóstico"
									: "Gerar diagnóstico IA"}
						</Button>
					</div>

					{diagnosticoIa ? (
						<p className="text-sm leading-relaxed whitespace-pre-line text-foreground">
							{diagnosticoIa}
						</p>
					) : (
						<p className="text-sm text-muted-foreground">
							Cruza as pulverizações do período com os saldos em estoque para destacar gargalos e prioridades. Quando gerado, entra automaticamente no PDF.
						</p>
					)}
				</CardContent>
			</Card>

			{total === 0 ? (
				<EmptyState />
			) : (
				<div className="relatorio-insights-grid">
					<Suspense
						fallback={
							<div className="h-[360px] rounded-2xl bg-muted/60 animate-pulse" />
						}
					>
						<PulverizacoesChart data={barData} />
					</Suspense>
					<RankingCulturas culturas={porCultura} />
				</div>
			)}
		</div>
	);
}
