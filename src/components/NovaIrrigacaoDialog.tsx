import { useState, useEffect } from "react";
import {
	Sheet,
	SheetContent,
	SheetHeader,
	SheetTitle,
	SheetDescription,
} from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { AlertTriangle, ArrowLeft, Calculator } from "lucide-react";
import {
	getCulturas,
	addPulverizacao,
	getProdutos,
	deduzirEstoqueProduto,
	type Cultura,
	type ProdutoEstoque,
} from "@/lib/db";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { CalculadoraCaldaPanel } from "@/components/CalculadoraCaldaPanel";
import { CulturaSection } from "@/components/sections/CulturaSection";
import { ProdutoDosagemSection } from "@/components/sections/ProdutoDosagemSection";
import { AgendamentoSection } from "@/components/sections/AgendamentoSection";
import type { AgendamentoPrefill } from "@/components/CalendarioIaBar";
import type { AvaliacaoJanela } from "@/lib/janelaPulverizacao";
import "../styles/components/NovaIrrigacaoDialog.css";

interface Props {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	defaultDate: string;
	onSaved: () => void;
	prefill?: AgendamentoPrefill | null;
	climaAlerta?: {
		avaliacao: AvaliacaoJanela;
		ventoKmh: number;
		tempC: number;
	} | null;
}

export function NovaIrrigacaoDialog({
	open,
	onOpenChange,
	defaultDate,
	onSaved,
	prefill,
	climaAlerta,
}: Props) {
	const [culturaId, setCulturaId] = useState("");
	const [horario, setHorario] = useState("06:00");
	const [produto, setProduto] = useState("");
	const [dosagem, setDosagem] = useState("");
	const [volumeCalda, setVolumeCalda] = useState("");
	const [observacao, setObservacao] = useState("");
	const [culturas, setCulturas] = useState<Cultura[]>([]);
	const [produtosEstoque, setProdutosEstoque] = useState<ProdutoEstoque[]>([]);
	const [selectedStockProduct, setSelectedStockProduct] =
		useState<ProdutoEstoque | null>(null);
	const [saving, setSaving] = useState(false);
	const [loadingCulturas, setLoadingCulturas] = useState(false);
	const [activeView, setActiveView] = useState<"form" | "calculadora">("form");
	const [calcProdutoTotal, setCalcProdutoTotal] = useState<number | null>(null);

	const navigate = useNavigate();

	useEffect(() => {
		if (open) {
			setActiveView("form");
			setLoadingCulturas(true);
			Promise.all([getCulturas(), getProdutos()])
				.then(([cList, pList]) => {
					setCulturas(cList);
					setProdutosEstoque(pList);
					if (prefill) {
						if (
							prefill.culturaId &&
							cList.some((c) => c.id === prefill.culturaId)
						) {
							setCulturaId(prefill.culturaId);
						}
						if (prefill.horario) setHorario(prefill.horario);
						if (prefill.dosagem) setDosagem(prefill.dosagem);
						if (prefill.volumeCalda) setVolumeCalda(prefill.volumeCalda);
						if (prefill.observacao) setObservacao(prefill.observacao);
						if (prefill.produto) {
							setProduto(prefill.produto);
							const match = pList.find(
								(p) =>
									p.nome.toLowerCase() === prefill.produto!.toLowerCase(),
							);
							setSelectedStockProduct(match || null);
						}
					}
				})
				.catch((e) => {
					console.error(e);
					toast.error("Erro ao carregar dados para o agendamento");
				})
				.finally(() => setLoadingCulturas(false));
		}
	}, [open, prefill]);

	const horaNum = Number(horario.slice(0, 2));
	const horarioPicoCalor =
		Number.isFinite(horaNum) && horaNum >= 10 && horaNum <= 16;
	const mostrarAlertaClima =
		horarioPicoCalor ||
		(climaAlerta && climaAlerta.avaliacao.status !== "ideal");

	const handleSelectProduto = (val: string) => {
		setProduto(val);
		const found = produtosEstoque.find((p) => p.nome === val || p.id === val);
		setSelectedStockProduct(found || null);
	};

	const handleApplyCalcResults = (results: {
		volumeCalda: string;
		dosagem: string;
		produto1Total?: number;
	}) => {
		setVolumeCalda(results.volumeCalda);
		setDosagem(results.dosagem);
		if (results.produto1Total && results.produto1Total > 0) {
			setCalcProdutoTotal(results.produto1Total);
		}
		toast.success("Valores da calculadora aplicados no agendamento.");
	};

	const handleSave = async () => {
		if (!culturaId) {
			toast.error("Selecione uma cultura");
			return;
		}
		if (!produto.trim()) {
			toast.error("Informe o tipo de produto");
			return;
		}
		setSaving(true);
		try {
			await addPulverizacao(
				culturaId,
				defaultDate,
				horario,
				produto.trim(),
				dosagem.trim(),
				volumeCalda.trim(),
				observacao.trim(),
			);

			if (selectedStockProduct) {
				const matchNumero = dosagem
					.replace(",", ".")
					.match(/(\d+(?:\.\d+)?)/);
				const numDosagem = matchNumero ? parseFloat(matchNumero[1]) : NaN;
				const qtdAbater =
					calcProdutoTotal && calcProdutoTotal > 0
						? calcProdutoTotal
						: !isNaN(numDosagem) && numDosagem > 0
							? numDosagem
							: 1;
				try {
					await deduzirEstoqueProduto(selectedStockProduct.id, qtdAbater);
					toast.success(
						`Pulverização agendada! Estoque de ${selectedStockProduct.nome} atualizado (-${qtdAbater} ${selectedStockProduct.unidade}).`,
					);
				} catch {
					toast.warning(
						`Pulverização agendada, mas não foi possível deduzir o estoque de ${selectedStockProduct.nome}. Atualize manualmente.`,
					);
				}
			} else {
				toast.success("Pulverização agendada!");
			}

			setCulturaId("");
			setHorario("06:00");
			setProduto("");
			setDosagem("");
			setVolumeCalda("");
			setObservacao("");
			setSelectedStockProduct(null);
			setCalcProdutoTotal(null);
			onOpenChange(false);
			onSaved();
		} catch {
			toast.error("Erro ao salvar agendamento");
		} finally {
			setSaving(false);
		}
	};

	const handleGoToCulturas = () => {
		onOpenChange(false);
		navigate("/culturas");
	};

	const dataFormatada = defaultDate.split("-").reverse().join("/");

	return (
		<Sheet open={open} onOpenChange={onOpenChange}>
			<SheetContent
				side="right"
				className="w-full sm:max-w-xl p-0 flex flex-col bg-card border-l border-border"
			>
				<SheetHeader className="px-6 py-4 border-b border-border text-left shrink-0">
					{activeView === "calculadora" ? (
						<div className="space-y-1 pr-8">
							<button
								type="button"
								onClick={() => setActiveView("form")}
								className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline mb-1"
							>
								<ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
								Voltar ao agendamento
							</button>
							<SheetTitle className="flex items-center gap-2 text-lg font-bold text-foreground">
								<Calculator className="h-5 w-5 text-primary" aria-hidden="true" />
								Calculadora de calda
							</SheetTitle>
							<SheetDescription>
								Calcule água, tanques cheios e saideira sem sair do agendamento.
							</SheetDescription>
						</div>
					) : (
						<div className="space-y-1 pr-8">
							<SheetTitle className="text-lg font-bold text-foreground">
								Agendar pulverização
							</SheetTitle>
							<SheetDescription className="font-data">
								Data selecionada: {dataFormatada}
							</SheetDescription>
						</div>
					)}
				</SheetHeader>

				{activeView === "calculadora" ? (
					<CalculadoraCaldaPanel
						defaultProduto1={selectedStockProduct?.nome || produto}
						onApplyResults={handleApplyCalcResults}
						onClose={() => setActiveView("form")}
					/>
				) : (
					<div className="flex flex-col flex-1 min-h-0">
						<div className="flex-1 overflow-y-auto px-6 py-5 dialog-form">
							<CulturaSection
								culturaId={culturaId}
								onCulturaChange={setCulturaId}
								culturas={culturas}
								loading={loadingCulturas}
								onGoToCulturas={handleGoToCulturas}
							/>

							<ProdutoDosagemSection
								produto={produto}
								onProdutoChange={handleSelectProduto}
								dosagem={dosagem}
								onDosagemChange={setDosagem}
								volumeCalda={volumeCalda}
								onVolumeCalcaChange={setVolumeCalda}
								produtosEstoque={produtosEstoque}
								selectedStockProduct={selectedStockProduct}
								onCalcularCalda={() => setActiveView("calculadora")}
							/>

							<AgendamentoSection
								horario={horario}
								onHorarioChange={setHorario}
								observacao={observacao}
								onObservacaoChange={setObservacao}
							/>

							{mostrarAlertaClima && (
								<div
									className="rounded-lg border p-3 text-xs space-y-2"
									style={{
										borderColor: "hsl(var(--warning) / 0.45)",
										backgroundColor: "hsl(var(--warning) / 0.08)",
									}}
								>
									<div className="flex items-start gap-2">
										<AlertTriangle
											className="h-4 w-4 shrink-0 mt-0.5"
											style={{ color: "hsl(var(--warning))" }}
											aria-hidden="true"
										/>
										<div className="space-y-0.5">
											<p className="font-semibold text-foreground">
												{horarioPicoCalor
													? `Horário (${horario}) em faixa de maior calor e evaporação`
													: `${climaAlerta?.avaliacao.titulo} (${Math.round(climaAlerta?.ventoKmh ?? 0)} km/h, ${Math.round(climaAlerta?.tempC ?? 0)}°C)`}
											</p>
											{climaAlerta &&
												climaAlerta.avaliacao.status !== "ideal" && (
													<p className="text-muted-foreground">
														{climaAlerta.avaliacao.motivos[0]}
													</p>
												)}
										</div>
									</div>
									{horarioPicoCalor && (
										<Button
											type="button"
											size="sm"
											variant="outline"
											onClick={() => setHorario("06:00")}
											className="h-8 text-xs"
										>
											Ajustar para 06:00 (menor vento e calor)
										</Button>
									)}
								</div>
							)}
						</div>

						<div className="flex items-center justify-end gap-2 px-6 py-4 border-t border-border bg-card shrink-0">
							<Button
								type="button"
								variant="outline"
								onClick={() => onOpenChange(false)}
								disabled={saving}
							>
								Cancelar
							</Button>
							<Button
								type="button"
								onClick={handleSave}
								disabled={
									!culturaId ||
									!produto ||
									culturas.length === 0 ||
									saving
								}
							>
								{saving ? "Salvando…" : "Salvar agendamento"}
							</Button>
						</div>
					</div>
				)}
			</SheetContent>
		</Sheet>
	);
}
