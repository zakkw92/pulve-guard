import { useState, useEffect, useCallback, lazy, Suspense } from "react";
import {
	SprayCan,
	CheckCircle,
	Clock,
	TrendingUp,
} from "lucide-react";
import {
	getPulverizacoes,
	getCulturas,
	type Pulverizacao,
	type Cultura,
} from "@/lib/db";
import {
	startOfMonth,
	endOfMonth,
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
import { Card } from "@/components/ui/card";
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

	const { total, concluidas, pendentes, taxaConclusao, porCultura, barData } =
		useRelatorioData(pulverizacoes, culturas, startDate, endDate);

	const handleDownloadPDF = async () => {
		const { gerarPdfRelatorio } = await import("@/lib/pdfGenerator");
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
					label="Conclusão"
					value={`${taxaConclusao}%`}
					color="info"
				/>
			</div>

			{total === 0 ? (
				<EmptyState />
			) : (
				<Card className="flex flex-wrap gap-5 bg-transparent border-none">
					<Suspense
						fallback={
							<div className="flex-1 min-w-[280px] h-64 rounded-2xl bg-muted/40 animate-pulse" />
						}
					>
						<PulverizacoesChart data={barData} />
					</Suspense>
					<RankingCulturas culturas={porCultura} />
				</Card>
			)}
		</div>
	);
}
