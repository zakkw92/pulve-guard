import { useState, useMemo } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Check, FileText, Layers, Plus, Trash2 } from "lucide-react";
import { calcularCaldaMistura } from "@/lib/calculoCalda";
import "../styles/CalculadoraCaldaDialog.css";

export interface CalculadoraItemPayload {
	nome: string;
	dosagem: string;
	quantidadeTotal: number;
	unidade: string;
}

export interface CalculadoraApplyPayload {
	volumeCalda: string;
	dosagem: string;
	produto1Total?: number;
	itens: CalculadoraItemPayload[];
}

interface CalcLinha {
	key: string;
	nome: string;
	dosagemHa: string;
	unidade: string;
}

interface CalculadoraCaldaPanelProps {
	defaultProduto1?: string;
	initialItens?: Array<{ nome: string; dosagem: string; unidade?: string }>;
	onApplyResults?: (data: CalculadoraApplyPayload) => void;
	onClose?: () => void;
}

function extrairNumeroDose(texto: string): string {
	const match = texto.replace(",", ".").match(/(\d+(?:\.\d+)?)/);
	return match ? match[1] : "";
}

function buildInitialLinhas(
	initialItens?: Array<{ nome: string; dosagem: string; unidade?: string }>,
	defaultProduto1?: string,
): CalcLinha[] {
	if (initialItens && initialItens.length > 0) {
		return initialItens.map((item, idx) => ({
			key: `calc-${idx}-${Date.now()}`,
			nome: item.nome,
			dosagemHa: extrairNumeroDose(item.dosagem),
			unidade: item.unidade || "L",
		}));
	}
	return [
		{
			key: `calc-0-${Date.now()}`,
			nome: defaultProduto1 || "",
			dosagemHa: "",
			unidade: "L",
		},
	];
}

export function CalculadoraCaldaPanel({
	defaultProduto1 = "",
	initialItens,
	onApplyResults,
	onClose,
}: CalculadoraCaldaPanelProps) {
	const [areaHa, setAreaHa] = useState<string>("");
	const [volumePorHectare, setVolumePorHectare] = useState<string>("");
	const [capacidadeTanque, setCapacidadeTanque] = useState<string>("");
	const [linhas, setLinhas] = useState<CalcLinha[]>(() =>
		buildInitialLinhas(initialItens, defaultProduto1),
	);

	const resultado = useMemo(() => {
		return calcularCaldaMistura({
			areaHa: Number(areaHa) || 0,
			volumePorHectare: Number(volumePorHectare) || 0,
			capacidadeTanque: Number(capacidadeTanque) || 0,
			produtos: linhas.map((l) => ({
				nome: l.nome,
				dosagemHa: Number(l.dosagemHa.replace(",", ".")) || 0,
				unidade: l.unidade,
			})),
		});
	}, [areaHa, volumePorHectare, capacidadeTanque, linhas]);

	const produtosAtivos = useMemo(
		() => resultado.produtos.filter((p) => p.dosagemHa > 0),
		[resultado.produtos],
	);

	const tanquesCheios = resultado.temTanqueFracionado
		? resultado.numeroTanques - 1
		: resultado.numeroTanques;

	const updateLinha = (key: string, patch: Partial<CalcLinha>) => {
		setLinhas((prev) =>
			prev.map((l) => (l.key === key ? { ...l, ...patch } : l)),
		);
	};

	const addLinha = () => {
		if (linhas.length >= 8) return;
		setLinhas((prev) => [
			...prev,
			{
				key: `calc-${prev.length}-${Date.now()}`,
				nome: "",
				dosagemHa: "",
				unidade: "L",
			},
		]);
	};

	const removeLinha = (key: string) => {
		setLinhas((prev) => (prev.length > 1 ? prev.filter((l) => l.key !== key) : prev));
	};

	const handleDownloadPDF = async () => {
		const { gerarPdfCalda } = await import("@/lib/pdfGenerator");
		const listaParaPdf =
			produtosAtivos.length > 0 ? produtosAtivos : resultado.produtos;
		gerarPdfCalda({
			areaHa,
			volumePorHectare,
			capacidadeTanque,
			produtos: listaParaPdf.map((p) => ({
				nome: p.nome,
				dosagemHa: String(p.dosagemHa),
				unidade: p.unidade,
				porTanqueCheio: p.porTanqueCheio,
				ultimoTanque: p.ultimoTanque,
				total: p.total,
			})),
			resultado,
		});
	};

	const handleApply = () => {
		if (onApplyResults) {
			const ativos =
				produtosAtivos.length > 0 ? produtosAtivos : resultado.produtos;
			const itensPayload: CalculadoraItemPayload[] = ativos.map((p) => ({
				nome: p.nome,
				dosagem: `${p.dosagemHa} ${p.unidade}/ha`,
				quantidadeTotal: Number(p.total.toFixed(3)),
				unidade: p.unidade,
			}));
			const dosagemTexto = itensPayload
				.map((i) => `${i.nome}: ${i.dosagem}`)
				.join(" | ");

			onApplyResults({
				volumeCalda: `${resultado.volumeTotalAgua.toLocaleString("pt-BR")} L`,
				dosagem: dosagemTexto,
				produto1Total: itensPayload[0]?.quantidadeTotal,
				itens: itensPayload,
			});
		}
		onClose?.();
	};

	return (
		<div className="flex flex-col flex-1 min-h-0">
			<div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
				<div className="calculadora-form-grid">
					<div className="calculadora-form-group">
						<Label htmlFor="calc-area" className="calculadora-form-label">
							Área do talhão (ha)
						</Label>
						<Input
							id="calc-area"
							type="number"
							min="0"
							step="0.1"
							placeholder="Ex: 30"
							value={areaHa}
							onChange={(e) => setAreaHa(e.target.value)}
							className="calculadora-form-input font-data"
						/>
					</div>
					<div className="calculadora-form-group">
						<Label htmlFor="calc-taxa" className="calculadora-form-label">
							Taxa de aplicação (L/ha)
						</Label>
						<Input
							id="calc-taxa"
							type="number"
							min="0"
							step="1"
							placeholder="Ex: 150"
							value={volumePorHectare}
							onChange={(e) => setVolumePorHectare(e.target.value)}
							className="calculadora-form-input font-data"
						/>
					</div>
					<div className="calculadora-form-group calculadora-form-fullwidth">
						<Label htmlFor="calc-tanque" className="calculadora-form-label">
							Capacidade do tanque do pulverizador (L)
						</Label>
						<Input
							id="calc-tanque"
							type="number"
							min="0"
							step="50"
							placeholder="Ex: 2000"
							value={capacidadeTanque}
							onChange={(e) => setCapacidadeTanque(e.target.value)}
							className="calculadora-form-input font-data"
						/>
					</div>
				</div>

				<div className="space-y-3">
					<div className="flex items-center justify-between gap-2">
						<p className="text-xs font-semibold text-foreground">
							Produtos da mistura ({linhas.length})
						</p>
						{linhas.length < 8 && (
							<Button
								type="button"
								variant="outline"
								size="sm"
								onClick={addLinha}
								className="h-7 text-xs gap-1"
							>
								<Plus className="h-3.5 w-3.5" aria-hidden="true" />
								Adicionar produto
							</Button>
						)}
					</div>

					<div className="space-y-2.5">
						{linhas.map((linha, idx) => (
							<div
								key={linha.key}
								className="rounded-lg border border-border bg-background p-3 space-y-2"
							>
								<div className="flex items-center justify-between">
									<span className="text-xs font-semibold text-muted-foreground">
										Produto {idx + 1}
									</span>
									{linhas.length > 1 && (
										<Button
											type="button"
											variant="ghost"
											size="sm"
											onClick={() => removeLinha(linha.key)}
											aria-label={`Remover produto ${idx + 1}`}
											className="h-6 px-2 text-xs text-muted-foreground hover:text-destructive"
										>
											<Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
										</Button>
									)}
								</div>
								<div className="calculadora-form-grid">
									<div className="calculadora-form-group">
										<Label
											htmlFor={`calc-nome-${linha.key}`}
											className="calculadora-form-label"
										>
											Nome
										</Label>
										<Input
											id={`calc-nome-${linha.key}`}
											type="text"
											value={linha.nome}
											onChange={(e) =>
												updateLinha(linha.key, { nome: e.target.value })
											}
											placeholder={idx === 0 ? "Ex: Opera" : "Ex: Assist (adjuvante)"}
											className="calculadora-form-input"
										/>
									</div>
									<div className="calculadora-form-group">
										<Label
											htmlFor={`calc-dose-${linha.key}`}
											className="calculadora-form-label"
										>
											Dose ({linha.unidade}/ha)
										</Label>
										<Input
											id={`calc-dose-${linha.key}`}
											type="number"
											min="0"
											step="0.001"
											placeholder="Ex: 1.5"
											value={linha.dosagemHa}
											onChange={(e) =>
												updateLinha(linha.key, { dosagemHa: e.target.value })
											}
											className="calculadora-form-input font-data"
										/>
									</div>
								</div>
							</div>
						))}
					</div>
				</div>

				{resultado.numeroTanques > 0 && (
					<div className="calculadora-resultado-container">
						<h4 className="calculadora-resultado-header">
							<Layers className="h-4 w-4" aria-hidden="true" />
							Plano de abastecimento
						</h4>

						<div className="calculadora-resultado-grid">
							<div className="calculadora-resultado-card">
								<span className="calculadora-resultado-label">
									Água total
								</span>
								<strong className="calculadora-resultado-value calculadora-resultado-value--primary font-data">
									{resultado.volumeTotalAgua.toLocaleString("pt-BR")} L
								</strong>
							</div>
							<div className="calculadora-resultado-card">
								<span className="calculadora-resultado-label">
									Abastecimentos
								</span>
								<strong className="calculadora-resultado-value font-data">
									{resultado.numeroTanques}{" "}
									{resultado.numeroTanques === 1 ? "tanque" : "tanques"}
								</strong>
							</div>
						</div>

						{produtosAtivos.length > 0 && (
							<div className="space-y-2 pt-1">
								{tanquesCheios > 0 && (
									<div className="calculadora-receita-row">
										<span className="font-semibold text-foreground">
											{tanquesCheios} tanque(s) cheio(s) ({capacidadeTanque} L)
										</span>
										<ul className="mt-1 space-y-0.5 text-xs text-muted-foreground font-data">
											{produtosAtivos.map((p, idx) => (
												<li key={`${p.nome}-${idx}`}>
													{p.nome}:{" "}
													<strong className="text-foreground">
														{p.porTanqueCheio.toFixed(2)} {p.unidade}
													</strong>{" "}
													(total {p.total.toFixed(2)} {p.unidade})
												</li>
											))}
										</ul>
									</div>
								)}

								{resultado.temTanqueFracionado && (
									<div className="calculadora-receita-row calculadora-receita-row--saideira">
										<span className="font-semibold text-foreground">
											1 saideira ({Math.round(resultado.volumeUltimoTanque)} L)
										</span>
										<ul className="mt-1 space-y-0.5 text-xs text-muted-foreground font-data">
											{produtosAtivos.map((p, idx) => (
												<li key={`${p.nome}-s-${idx}`}>
													{p.nome}:{" "}
													<strong className="text-foreground">
														{p.ultimoTanque.toFixed(2)} {p.unidade}
													</strong>
												</li>
											))}
										</ul>
									</div>
								)}
							</div>
						)}
					</div>
				)}
			</div>

			<div className="calculadora-dialog-footer">
				<Button
					type="button"
					variant="outline"
					size="sm"
					className="calculadora-button-pdf"
					onClick={handleDownloadPDF}
					disabled={resultado.numeroTanques === 0}
				>
					<FileText className="h-4 w-4" aria-hidden="true" />
					Receita PDF
				</Button>
				<div className="calculadora-button-group">
					{onClose && (
						<Button type="button" variant="outline" size="sm" onClick={onClose}>
							Voltar
						</Button>
					)}
					{onApplyResults && (
						<Button
							type="button"
							size="sm"
							onClick={handleApply}
							disabled={resultado.numeroTanques === 0}
							className="gap-1.5"
						>
							<Check className="h-4 w-4" aria-hidden="true" />
							Usar no agendamento
						</Button>
					)}
				</div>
			</div>
		</div>
	);
}
