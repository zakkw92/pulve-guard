import { useState, useMemo, useRef, useEffect } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select";
import {
	Check,
	FileText,
	FileUp,
	Layers,
	Loader2,
	MapPin,
	Plus,
	Trash2,
} from "lucide-react";
import { calcularCaldaMistura } from "@/lib/calculoCalda";
import { api } from "@/services/api";
import { toast } from "sonner";
import "../styles/CalculadoraCaldaDialog.css";

const PULVERIZADOR_CONFIG_KEY = "pulveguard_pulverizador_config_v1";
const UNIDADES = ["L", "kg", "mL", "g"] as const;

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
	culturaSugerida?: string;
	observacaoExtra?: string;
}

interface CalcLinha {
	key: string;
	nome: string;
	dosagemHa: string;
	unidade: string;
	coberturaPct: string;
}

interface GlebaExtraida {
	nome: string;
	cultura: string;
	areaHa: number;
	observacao: string;
	produtos: Array<{
		nome: string;
		dosagemHa: number;
		unidade: "L" | "kg" | "mL" | "g";
		coberturaPct: number;
	}>;
}

interface CalculadoraCaldaPanelProps {
	defaultProduto1?: string;
	initialItens?: Array<{ nome: string; dosagem: string; unidade?: string }>;
	onApplyResults?: (data: CalculadoraApplyPayload) => void;
	onClose?: () => void;
}

function readPulverizadorConfig(): {
	volumePorHectare: string;
	capacidadeTanque: string;
} {
	try {
		const raw = localStorage.getItem(PULVERIZADOR_CONFIG_KEY);
		if (!raw) return { volumePorHectare: "", capacidadeTanque: "" };
		const parsed = JSON.parse(raw) as {
			volumePorHectare?: string;
			capacidadeTanque?: string;
		};
		return {
			volumePorHectare: parsed.volumePorHectare ?? "",
			capacidadeTanque: parsed.capacidadeTanque ?? "",
		};
	} catch {
		return { volumePorHectare: "", capacidadeTanque: "" };
	}
}

function writePulverizadorConfig(
	volumePorHectare: string,
	capacidadeTanque: string,
) {
	try {
		localStorage.setItem(
			PULVERIZADOR_CONFIG_KEY,
			JSON.stringify({ volumePorHectare, capacidadeTanque }),
		);
	} catch {
		// Ignora erro de quota
	}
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
			coberturaPct: "100",
		}));
	}
	return [
		{
			key: `calc-0-${Date.now()}`,
			nome: defaultProduto1 || "",
			dosagemHa: "",
			unidade: "L",
			coberturaPct: "100",
		},
	];
}

async function fileToPayload(
	file: File,
): Promise<{ mimeType: string; base64: string }> {
	if (file.type === "application/pdf") {
		if (file.size > 3_800_000) {
			throw new Error("PDF acima de 3,8 MB. Envie um arquivo menor.");
		}
		const dataUrl = await new Promise<string>((resolve, reject) => {
			const reader = new FileReader();
			reader.onload = () => resolve(String(reader.result ?? ""));
			reader.onerror = () => reject(new Error("Falha ao ler PDF"));
			reader.readAsDataURL(file);
		});
		return {
			mimeType: "application/pdf",
			base64: dataUrl.replace(/^data:[^;]+;base64,/, ""),
		};
	}

	if (!file.type.startsWith("image/")) {
		throw new Error("Envie um PDF ou foto (JPG, PNG, WebP) da ficha de campo.");
	}

	const bitmapUrl = URL.createObjectURL(file);
	try {
		const img = await new Promise<HTMLImageElement>((resolve, reject) => {
			const el = new Image();
			el.onload = () => resolve(el);
			el.onerror = () => reject(new Error("Não foi possível ler a imagem"));
			el.src = bitmapUrl;
		});
		const maxDim = 1600;
		const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
		const canvas = document.createElement("canvas");
		canvas.width = Math.max(1, Math.round(img.width * scale));
		canvas.height = Math.max(1, Math.round(img.height * scale));
		const ctx = canvas.getContext("2d");
		if (!ctx) throw new Error("Canvas indisponível");
		ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
		const dataUrl = canvas.toDataURL("image/jpeg", 0.84);
		return {
			mimeType: "image/jpeg",
			base64: dataUrl.replace(/^data:[^;]+;base64,/, ""),
		};
	} finally {
		URL.revokeObjectURL(bitmapUrl);
	}
}

export function CalculadoraCaldaPanel({
	defaultProduto1 = "",
	initialItens,
	onApplyResults,
	onClose,
}: CalculadoraCaldaPanelProps) {
	const savedSprayer = useMemo(() => readPulverizadorConfig(), []);
	const [areaHa, setAreaHa] = useState<string>("");
	const [volumePorHectare, setVolumePorHectare] = useState<string>(
		savedSprayer.volumePorHectare,
	);
	const [capacidadeTanque, setCapacidadeTanque] = useState<string>(
		savedSprayer.capacidadeTanque,
	);
	const [linhas, setLinhas] = useState<CalcLinha[]>(() =>
		buildInitialLinhas(initialItens, defaultProduto1),
	);
	const [glebasImportadas, setGlebasImportadas] = useState<GlebaExtraida[]>([]);
	const [glebaAtivaIdx, setGlebaAtivaIdx] = useState<number>(0);
	const [lendoFicha, setLendoFicha] = useState(false);
	const fileInputRef = useRef<HTMLInputElement | null>(null);

	useEffect(() => {
		if (volumePorHectare || capacidadeTanque) {
			writePulverizadorConfig(volumePorHectare, capacidadeTanque);
		}
	}, [volumePorHectare, capacidadeTanque]);

	const glebaAtiva = glebasImportadas[glebaAtivaIdx] ?? null;

	const aplicarGleba = (gleba: GlebaExtraida, idx: number) => {
		setGlebaAtivaIdx(idx);
		setAreaHa(gleba.areaHa > 0 ? String(gleba.areaHa) : "");
		setLinhas(
			gleba.produtos.map((p, pIdx) => ({
				key: `ficha-${idx}-${pIdx}-${Date.now()}`,
				nome: p.nome,
				dosagemHa: String(p.dosagemHa),
				unidade: p.unidade,
				coberturaPct: String(p.coberturaPct),
			})),
		);
	};

	const handleImportarFicha = async (
		e: React.ChangeEvent<HTMLInputElement>,
	) => {
		const file = e.target.files?.[0];
		e.target.value = "";
		if (!file) return;

		setLendoFicha(true);
		try {
			const payload = await fileToPayload(file);
			const res = await api.post<{ glebas: GlebaExtraida[] }>(
				"/ia/ler-ficha",
				payload,
			);
			const glebas = Array.isArray(res?.glebas) ? res.glebas : [];
			if (glebas.length === 0) {
				toast.error("Nenhuma recomendação encontrada na ficha.");
				return;
			}
			setGlebasImportadas(glebas);
			aplicarGleba(glebas[0], 0);
			toast.success(
				glebas.length > 1
					? `${glebas.length} glebas extraídas da ficha. Alterne entre elas acima.`
					: `Ficha lida: ${glebas[0].produtos.length} produto(s) carregado(s).`,
			);
		} catch (err) {
			const msg =
				err instanceof Error ? err.message : "Erro ao ler ficha de campo";
			toast.error(msg);
		} finally {
			setLendoFicha(false);
		}
	};

	const resultado = useMemo(() => {
		return calcularCaldaMistura({
			areaHa: Number(areaHa.replace(",", ".")) || 0,
			volumePorHectare: Number(volumePorHectare.replace(",", ".")) || 0,
			capacidadeTanque: Number(capacidadeTanque.replace(",", ".")) || 0,
			produtos: linhas.map((l) => {
				const cob = Number(l.coberturaPct.replace(",", "."));
				return {
					nome: l.nome,
					dosagemHa: Number(l.dosagemHa.replace(",", ".")) || 0,
					unidade: l.unidade,
					coberturaPct: Number.isFinite(cob) && cob >= 0 ? Math.min(100, cob) : 100,
				};
			}),
		});
	}, [areaHa, volumePorHectare, capacidadeTanque, linhas]);

	const produtosAtivos = useMemo(
		() => resultado.produtos.filter((p) => p.dosagemHa > 0),
		[resultado.produtos],
	);

	const tanquesCheios = resultado.temTanqueFracionado
		? resultado.numeroTanques - 1
		: resultado.numeroTanques;

	const faltaDadosPulverizador =
		Number(areaHa.replace(",", ".")) > 0 &&
		(Number(volumePorHectare.replace(",", ".")) <= 0 ||
			Number(capacidadeTanque.replace(",", ".")) <= 0);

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
				coberturaPct: "100",
			},
		]);
	};

	const removeLinha = (key: string) => {
		setLinhas((prev) =>
			prev.length > 1 ? prev.filter((l) => l.key !== key) : prev,
		);
	};

	const handleDownloadPDF = async () => {
		const { gerarPdfCalda } = await import("@/lib/pdfGenerator");
		const listaParaPdf =
			produtosAtivos.length > 0 ? produtosAtivos : resultado.produtos;
		gerarPdfCalda({
			glebaNome: glebaAtiva?.nome,
			areaHa,
			volumePorHectare,
			capacidadeTanque,
			produtos: listaParaPdf.map((p) => ({
				nome: p.nome,
				dosagemHa: String(p.dosagemHa),
				unidade: p.unidade,
				coberturaPct: p.coberturaPct,
				areaEfetivaHa: p.areaEfetivaHa,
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
				dosagem:
					p.coberturaPct < 100
						? `${p.dosagemHa} ${p.unidade}/ha (cob. ${p.coberturaPct}%)`
						: `${p.dosagemHa} ${p.unidade}/ha`,
				quantidadeTotal: Number(p.total.toFixed(3)),
				unidade: p.unidade,
			}));
			const dosagemTexto = itensPayload
				.map((i) => `${i.nome}: ${i.dosagem}`)
				.join(" | ");

			const obsPartes: string[] = [];
			if (glebaAtiva?.nome) {
				obsPartes.push(`${glebaAtiva.nome} (${areaHa} ha)`);
			}
			if (glebaAtiva?.observacao) {
				obsPartes.push(glebaAtiva.observacao);
			}

			onApplyResults({
				volumeCalda: `${resultado.volumeTotalAgua.toLocaleString("pt-BR")} L (${volumePorHectare} L/ha)`,
				dosagem: dosagemTexto,
				produto1Total: itensPayload[0]?.quantidadeTotal,
				itens: itensPayload,
				culturaSugerida: glebaAtiva?.cultura || undefined,
				observacaoExtra: obsPartes.length > 0 ? obsPartes.join(" · ") : undefined,
			});
		}
		onClose?.();
	};

	return (
		<div className="flex flex-col flex-1 min-h-0">
			<div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
				{/* Importação de Ficha de Campo (PDF ou Foto) */}
				<div className="calculadora-import-box">
					<div className="flex flex-wrap items-center justify-between gap-2">
						<div className="space-y-0.5 min-w-0">
							<p className="text-xs font-semibold text-foreground">
								Ficha de campo ou receituário (PDF / foto)
							</p>
							<p className="text-xs text-muted-foreground">
								Extrai áreas, produtos, doses e cobertura (%) automaticamente.
							</p>
						</div>
						<input
							ref={fileInputRef}
							type="file"
							accept="application/pdf,image/*"
							onChange={handleImportarFicha}
							className="hidden"
						/>
						<Button
							type="button"
							variant="outline"
							size="sm"
							onClick={() => fileInputRef.current?.click()}
							disabled={lendoFicha}
							aria-disabled={lendoFicha}
							className="gap-1.5 shrink-0 focus-visible:ring-2 focus-visible:ring-ring active:scale-[0.98] disabled:opacity-50"
						>
							{lendoFicha ? (
								<Loader2
									className="h-4 w-4 motion-safe:animate-spin"
									aria-hidden="true"
								/>
							) : (
								<FileUp className="h-4 w-4" aria-hidden="true" />
							)}
							{lendoFicha ? "Lendo ficha…" : "Importar ficha"}
						</Button>
					</div>

					{glebasImportadas.length > 0 && (
						<div className="pt-2.5 border-t border-border space-y-1.5">
							<span className="text-xs font-medium text-muted-foreground flex items-center gap-1">
								<MapPin className="h-3.5 w-3.5" aria-hidden="true" />
								{glebasImportadas.length > 1
									? "Selecione a gleba da ficha:"
									: "Gleba importada:"}
							</span>
							<div className="flex flex-wrap gap-1.5">
								{glebasImportadas.map((g, idx) => {
									const active = idx === glebaAtivaIdx;
									return (
										<button
											key={`${g.nome}-${idx}`}
											type="button"
											onClick={() => aplicarGleba(g, idx)}
											className={`calculadora-gleba-chip ${
												active ? "calculadora-gleba-chip--active" : ""
											}`}
										>
											<span>{g.nome}</span>
											{g.areaHa > 0 && (
												<span className="font-data opacity-85">
													· {g.areaHa.toLocaleString("pt-BR")} ha
												</span>
											)}
										</button>
									);
								})}
							</div>
						</div>
					)}
				</div>

				{/* Parâmetros da Área & Pulverizador */}
				<div className="calculadora-form-grid">
					<div className="calculadora-form-group calculadora-form-fullwidth">
						<Label htmlFor="calc-area" className="calculadora-form-label">
							Área do talhão (ha)
						</Label>
						<Input
							id="calc-area"
							type="number"
							min="0"
							step="0.01"
							placeholder="Ex: 79.4"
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
							placeholder="Ex: 100"
							value={volumePorHectare}
							onChange={(e) => setVolumePorHectare(e.target.value)}
							className="calculadora-form-input font-data"
						/>
					</div>

					<div className="calculadora-form-group">
						<Label htmlFor="calc-tanque" className="calculadora-form-label">
							Tanque do pulverizador (L)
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

				{faltaDadosPulverizador && (
					<div className="calculadora-hint-banner">
						Informe a <strong>taxa de aplicação (L/ha)</strong> e a{" "}
						<strong>capacidade do tanque (L)</strong> do seu pulverizador acima.
						Os valores ficam salvos para as próximas fichas.
					</div>
				)}

				{/* Lista de Produtos da Mistura */}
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

								<div className="calculadora-form-group">
									<Label
										htmlFor={`calc-nome-${linha.key}`}
										className="calculadora-form-label"
									>
										Nome do produto
									</Label>
									<Input
										id={`calc-nome-${linha.key}`}
										type="text"
										value={linha.nome}
										onChange={(e) =>
											updateLinha(linha.key, { nome: e.target.value })
										}
										placeholder={
											idx === 0 ? "Ex: BRAVENGIS" : "Ex: ADSIS / FEROCE"
										}
										className="calculadora-form-input"
									/>
								</div>

								<div className="grid grid-cols-3 gap-2">
									<div className="calculadora-form-group">
										<Label
											htmlFor={`calc-dose-${linha.key}`}
											className="calculadora-form-label"
										>
											Dose/ha
										</Label>
										<Input
											id={`calc-dose-${linha.key}`}
											type="number"
											min="0"
											step="0.001"
											placeholder="1.0"
											value={linha.dosagemHa}
											onChange={(e) =>
												updateLinha(linha.key, { dosagemHa: e.target.value })
											}
											className="calculadora-form-input font-data"
										/>
									</div>

									<div className="calculadora-form-group">
										<Label
											htmlFor={`calc-unid-${linha.key}`}
											className="calculadora-form-label"
										>
											Unidade
										</Label>
										<Select
											value={linha.unidade}
											onValueChange={(val) =>
												updateLinha(linha.key, { unidade: val })
											}
										>
											<SelectTrigger
												id={`calc-unid-${linha.key}`}
												className="bg-background"
											>
												<SelectValue />
											</SelectTrigger>
											<SelectContent>
												{UNIDADES.map((u) => (
													<SelectItem key={u} value={u}>
														{u}/ha
													</SelectItem>
												))}
											</SelectContent>
										</Select>
									</div>

									<div className="calculadora-form-group">
										<Label
											htmlFor={`calc-cob-${linha.key}`}
											className="calculadora-form-label"
										>
											Cobertura (%)
										</Label>
										<Input
											id={`calc-cob-${linha.key}`}
											type="number"
											min="1"
											max="100"
											step="1"
											value={linha.coberturaPct}
											onChange={(e) =>
												updateLinha(linha.key, {
													coberturaPct: e.target.value,
												})
											}
											className="calculadora-form-input font-data"
										/>
									</div>
								</div>
							</div>
						))}
					</div>
				</div>

				{/* Plano de Abastecimento */}
				{resultado.numeroTanques > 0 && (
					<div className="calculadora-resultado-container">
						<h4 className="calculadora-resultado-header">
							<Layers className="h-4 w-4" aria-hidden="true" />
							Plano de abastecimento
							{glebaAtiva?.nome ? `: ${glebaAtiva.nome}` : ""}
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
										<ul className="mt-1 space-y-1 text-xs text-muted-foreground font-data">
											{produtosAtivos.map((p, idx) => (
												<li key={`${p.nome}-${idx}`}>
													{p.nome}:{" "}
													<strong className="text-foreground">
														{p.porTanqueCheio.toFixed(2)} {p.unidade}
													</strong>{" "}
													· total{" "}
													<strong className="text-foreground">
														{p.total.toFixed(2)} {p.unidade}
													</strong>
													{p.coberturaPct < 100 && (
														<span className="block text-[11px] text-warning font-sans">
															Cobertura {p.coberturaPct}% ({p.areaEfetivaHa.toFixed(1)} ha): usar dose cheia apenas nas áreas tratadas.
														</span>
													)}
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
													{p.coberturaPct < 100 && (
														<span className="font-sans">
															{" "}
															(se esta área receber {p.nome})
														</span>
													)}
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
