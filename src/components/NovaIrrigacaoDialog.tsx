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
	type PulverizacaoItemInput,
} from "@/lib/db";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import {
	CalculadoraCaldaPanel,
	type CalculadoraApplyPayload,
} from "@/components/CalculadoraCaldaPanel";
import { CulturaSection } from "@/components/sections/CulturaSection";
import {
	ProdutoDosagemSection,
	type MisturaItemDraft,
} from "@/components/sections/ProdutoDosagemSection";
import { AgendamentoSection } from "@/components/sections/AgendamentoSection";
import type { AgendamentoPrefill } from "@/components/CalendarioIaBar";
import type { AvaliacaoJanela } from "@/lib/janelaPulverizacao";
import "../styles/components/NovaIrrigacaoDialog.css";

interface Props {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	defaultDate: string;
	onSaved: () => void;
	initialView?: "form" | "calculadora";
	prefill?: AgendamentoPrefill | null;
	climaAlerta?: {
		avaliacao: AvaliacaoJanela;
		ventoKmh: number;
		tempC: number;
	} | null;
}

function createEmptyItem(idx = 0): MisturaItemDraft {
	return {
		key: `mix-${idx}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
		produto: "",
		dosagem: "",
		quantidadeTotal: null,
	};
}

export function NovaIrrigacaoDialog({
	open,
	onOpenChange,
	defaultDate,
	onSaved,
	initialView = "form",
	prefill,
	climaAlerta,
}: Props) {
	const [culturaId, setCulturaId] = useState("");
	const [horario, setHorario] = useState("06:00");
	const [itens, setItens] = useState<MisturaItemDraft[]>(() => [
		createEmptyItem(0),
	]);
	const [volumeCalda, setVolumeCalda] = useState("");
	const [observacao, setObservacao] = useState("");
	const [culturas, setCulturas] = useState<Cultura[]>([]);
	const [produtosEstoque, setProdutosEstoque] = useState<ProdutoEstoque[]>([]);
	const [saving, setSaving] = useState(false);
	const [loadingCulturas, setLoadingCulturas] = useState(false);
	const [activeView, setActiveView] = useState<"form" | "calculadora">("form");

	const navigate = useNavigate();

	useEffect(() => {
		if (open) {
			setActiveView(initialView);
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
						if (prefill.volumeCalda) setVolumeCalda(prefill.volumeCalda);
						if (prefill.observacao) setObservacao(prefill.observacao);
						if (prefill.produto || prefill.dosagem) {
							const match = prefill.produto
								? pList.find(
										(p) =>
											p.nome.toLowerCase() ===
											prefill.produto!.toLowerCase(),
									)
								: null;
							setItens([
								{
									...createEmptyItem(0),
									produto: match?.nome || prefill.produto || "",
									dosagem: prefill.dosagem || "",
								},
							]);
						}
					}
				})
				.catch((e) => {
					console.error(e);
					toast.error("Erro ao carregar dados para o agendamento");
				})
				.finally(() => setLoadingCulturas(false));
		}
	}, [open, prefill, initialView]);

	const horaNum = Number(horario.slice(0, 2));
	const horarioPicoCalor =
		Number.isFinite(horaNum) && horaNum >= 10 && horaNum <= 16;
	const mostrarAlertaClima =
		horarioPicoCalor ||
		(climaAlerta && climaAlerta.avaliacao.status !== "ideal");

	const itensValidos = itens.filter((i) => i.produto.trim().length >= 2);

	const handleUpdateItem = (
		key: string,
		patch: Partial<Pick<MisturaItemDraft, "produto" | "dosagem" | "quantidadeTotal">>,
	) => {
		setItens((prev) =>
			prev.map((item) => (item.key === key ? { ...item, ...patch } : item)),
		);
	};

	const handleAddItem = () => {
		setItens((prev) => [...prev, createEmptyItem(prev.length)]);
	};

	const handleRemoveItem = (key: string) => {
		setItens((prev) =>
			prev.length > 1 ? prev.filter((item) => item.key !== key) : prev,
		);
	};

	const handleApplyCalcResults = (results: CalculadoraApplyPayload) => {
		setVolumeCalda(results.volumeCalda);
		if (results.itens && results.itens.length > 0) {
			setItens(
				results.itens.map((item, idx) => {
					const stockMatch = produtosEstoque.find(
						(p) => p.nome.toLowerCase() === item.nome.toLowerCase(),
					);
					return {
						...createEmptyItem(idx),
						produto: stockMatch?.nome || item.nome,
						dosagem: item.dosagem,
						quantidadeTotal: item.quantidadeTotal,
					};
				}),
			);
		}
		if (!culturaId && results.culturaSugerida) {
			const alvo = results.culturaSugerida.toLowerCase();
			const matchCultura = culturas.find(
				(c) =>
					alvo.includes(c.nome.toLowerCase()) ||
					c.nome.toLowerCase().includes(alvo),
			);
			if (matchCultura) setCulturaId(matchCultura.id);
		}
		if (results.observacaoExtra && !observacao.trim()) {
			setObservacao(results.observacaoExtra);
		}
		toast.success("Receita da calculadora aplicada na mistura.");
	};

	const handleSave = async () => {
		if (!culturaId) {
			toast.error("Selecione uma cultura");
			return;
		}
		if (itensValidos.length === 0) {
			toast.error("Informe pelo menos um produto");
			return;
		}

		const produtoResumo = itensValidos
			.map((i) => i.produto.trim())
			.join(" + ");
		const dosagemResumo =
			itensValidos.length === 1
				? itensValidos[0].dosagem.trim()
				: itensValidos
						.map((i) =>
							i.dosagem.trim()
								? `${i.produto.trim()}: ${i.dosagem.trim()}`
								: i.produto.trim(),
						)
						.join(" | ");

		const itensParaSalvar: PulverizacaoItemInput[] = itensValidos.map((item) => {
			const stock = produtosEstoque.find(
				(p) =>
					p.nome.toLowerCase() === item.produto.trim().toLowerCase() ||
					p.id === item.produto,
			);
			return {
				produtoId: stock?.id ?? null,
				nomeProduto: stock?.nome || item.produto.trim(),
				dosagem: item.dosagem.trim(),
				quantidadeTotal: item.quantidadeTotal ?? null,
				unidade: stock?.unidade ?? null,
			};
		});

		setSaving(true);
		try {
			await addPulverizacao(
				culturaId,
				defaultDate,
				horario,
				produtoResumo,
				dosagemResumo,
				volumeCalda.trim(),
				observacao.trim(),
				itensParaSalvar,
			);

			const deduzidos: string[] = [];
			const falhasEstoque: string[] = [];

			for (const item of itensParaSalvar) {
				if (!item.produtoId) continue;
				const matchNumero = item.dosagem
					.replace(",", ".")
					.match(/(\d+(?:\.\d+)?)/);
				const numDosagem = matchNumero ? parseFloat(matchNumero[1]) : NaN;
				const qtdAbater =
					item.quantidadeTotal && item.quantidadeTotal > 0
						? item.quantidadeTotal
						: !Number.isNaN(numDosagem) && numDosagem > 0
							? numDosagem
							: 1;
				try {
					await deduzirEstoqueProduto(item.produtoId, qtdAbater);
					deduzidos.push(
						`${item.nomeProduto} (-${qtdAbater}${item.unidade ? ` ${item.unidade}` : ""})`,
					);
				} catch {
					falhasEstoque.push(item.nomeProduto);
				}
			}

			if (falhasEstoque.length > 0) {
				toast.warning(
					`Pulverização agendada, mas não foi possível abater estoque de: ${falhasEstoque.join(", ")}.`,
				);
			} else if (deduzidos.length > 0) {
				toast.success(
					`Pulverização agendada! Estoque atualizado: ${deduzidos.join(", ")}.`,
				);
			} else {
				toast.success("Pulverização agendada!");
			}

			setCulturaId("");
			setHorario("06:00");
			setItens([createEmptyItem(0)]);
			setVolumeCalda("");
			setObservacao("");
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

	const initialCalcItens = itens
		.filter((i) => i.produto.trim() || i.dosagem.trim())
		.map((i) => {
			const stock = produtosEstoque.find(
				(p) => p.nome.toLowerCase() === i.produto.trim().toLowerCase(),
			);
			return {
				nome: stock?.nome || i.produto,
				dosagem: i.dosagem,
				unidade: stock?.unidade || "L",
			};
		});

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
								Calcule água, mistura de tanque cheio e saideira sem sair do agendamento.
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
						initialItens={
							initialCalcItens.length > 0 ? initialCalcItens : undefined
						}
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
								itens={itens}
								onUpdateItem={handleUpdateItem}
								onAddItem={handleAddItem}
								onRemoveItem={handleRemoveItem}
								volumeCalda={volumeCalda}
								onVolumeCalcaChange={setVolumeCalda}
								produtosEstoque={produtosEstoque}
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
									itensValidos.length === 0 ||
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
