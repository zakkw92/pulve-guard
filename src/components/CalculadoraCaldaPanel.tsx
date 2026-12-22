import { useState, useMemo, useEffect } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Check, FileText, Layers } from "lucide-react";
import { calcularCalda } from "@/lib/calculoCalda";
import "../styles/CalculadoraCaldaDialog.css";

export interface CalculadoraApplyPayload {
	volumeCalda: string;
	dosagem: string;
	produto1Total?: number;
}

interface CalculadoraCaldaPanelProps {
	defaultProduto1?: string;
	onApplyResults?: (data: CalculadoraApplyPayload) => void;
	onClose?: () => void;
}

export function CalculadoraCaldaPanel({
	defaultProduto1 = "",
	onApplyResults,
	onClose,
}: CalculadoraCaldaPanelProps) {
	const [areaHa, setAreaHa] = useState<string>("");
	const [volumePorHectare, setVolumePorHectare] = useState<string>("");
	const [nomeProduto1, setNomeProduto1] = useState<string>(defaultProduto1);
	const [dosagemProduto1Ha, setDosagemProduto1Ha] = useState<string>("");
	const [nomeProduto2, setNomeProduto2] = useState<string>("");
	const [dosagemProduto2Ha, setDosagemProduto2Ha] = useState<string>("");
	const [capacidadeTanque, setCapacidadeTanque] = useState<string>("");

	useEffect(() => {
		if (defaultProduto1 && !nomeProduto1) {
			setNomeProduto1(defaultProduto1);
		}
	}, [defaultProduto1, nomeProduto1]);

	const resultado = useMemo(() => {
		return calcularCalda({
			areaHa: Number(areaHa) || 0,
			volumePorHectare: Number(volumePorHectare) || 0,
			dosagemProduto1Ha: Number(dosagemProduto1Ha) || 0,
			dosagemProduto2Ha: Number(dosagemProduto2Ha) || 0,
			capacidadeTanque: Number(capacidadeTanque) || 0,
		});
	}, [
		areaHa,
		volumePorHectare,
		dosagemProduto1Ha,
		dosagemProduto2Ha,
		capacidadeTanque,
	]);

	const tanquesCheios = resultado.temTanqueFracionado
		? resultado.numeroTanques - 1
		: resultado.numeroTanques;

	const temProduto2 = Number(dosagemProduto2Ha) > 0;

	const handleDownloadPDF = async () => {
		const { gerarPdfCalda } = await import("@/lib/pdfGenerator");
		gerarPdfCalda({
			areaHa,
			volumePorHectare,
			capacidadeTanque,
			nomeProduto1,
			dosagemProduto1Ha,
			nomeProduto2,
			dosagemProduto2Ha,
			resultado,
		});
	};

	const handleApply = () => {
		if (onApplyResults) {
			let dosagemTexto = `${nomeProduto1 || "P1"}: ${dosagemProduto1Ha} L/ha`;
			if (temProduto2) {
				dosagemTexto += ` | ${nomeProduto2 || "P2"}: ${dosagemProduto2Ha} L/ha`;
			}
			onApplyResults({
				volumeCalda: `${resultado.volumeTotalAgua.toLocaleString("pt-BR")} L`,
				dosagem: dosagemTexto,
				produto1Total: resultado.produto1Total,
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

					<div className="calculadora-form-group">
						<Label htmlFor="calc-p1-nome" className="calculadora-form-label">
							Produto 1
						</Label>
						<Input
							id="calc-p1-nome"
							type="text"
							value={nomeProduto1}
							onChange={(e) => setNomeProduto1(e.target.value)}
							placeholder="Ex: HEAT"
							className="calculadora-form-input"
						/>
					</div>
					<div className="calculadora-form-group">
						<Label htmlFor="calc-p1-dose" className="calculadora-form-label">
							Dose Produto 1 (L ou kg/ha)
						</Label>
						<Input
							id="calc-p1-dose"
							type="number"
							min="0"
							step="0.001"
							placeholder="Ex: 1.5"
							value={dosagemProduto1Ha}
							onChange={(e) => setDosagemProduto1Ha(e.target.value)}
							className="calculadora-form-input font-data"
						/>
					</div>

					<div className="calculadora-form-group">
						<Label htmlFor="calc-p2-nome" className="calculadora-form-label">
							Produto 2 (opcional)
						</Label>
						<Input
							id="calc-p2-nome"
							type="text"
							value={nomeProduto2}
							onChange={(e) => setNomeProduto2(e.target.value)}
							placeholder="Ex: AMINOL 806"
							className="calculadora-form-input"
						/>
					</div>
					<div className="calculadora-form-group">
						<Label htmlFor="calc-p2-dose" className="calculadora-form-label">
							Dose Produto 2 (opcional)
						</Label>
						<Input
							id="calc-p2-dose"
							type="number"
							min="0"
							step="0.001"
							placeholder="Ex: 0.5"
							value={dosagemProduto2Ha}
							onChange={(e) => setDosagemProduto2Ha(e.target.value)}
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

						<div className="space-y-2 pt-1">
							{tanquesCheios > 0 && (
								<div className="calculadora-receita-row">
									<span className="font-semibold text-foreground">
										{tanquesCheios} tanque(s) cheio(s) ({capacidadeTanque} L)
									</span>
									<p className="text-xs text-muted-foreground font-data mt-0.5">
										{nomeProduto1 || "Produto 1"}:{" "}
										<strong className="text-foreground">
											{resultado.produto1PorTanqueCheio.toFixed(2)}
										</strong>{" "}
										L/kg
										{temProduto2 && (
											<>
												{" "}
												| {nomeProduto2 || "Produto 2"}:{" "}
												<strong className="text-foreground">
													{resultado.produto2PorTanqueCheio.toFixed(2)}
												</strong>{" "}
												L/kg
											</>
										)}
									</p>
								</div>
							)}

							{resultado.temTanqueFracionado && (
								<div className="calculadora-receita-row calculadora-receita-row--saideira">
									<span className="font-semibold text-foreground">
										1 saideira ({Math.round(resultado.volumeUltimoTanque)} L)
									</span>
									<p className="text-xs text-muted-foreground font-data mt-0.5">
										{nomeProduto1 || "Produto 1"}:{" "}
										<strong className="text-foreground">
											{resultado.produto1UltimoTanque.toFixed(2)}
										</strong>{" "}
										L/kg
										{temProduto2 && (
											<>
												{" "}
												| {nomeProduto2 || "Produto 2"}:{" "}
												<strong className="text-foreground">
													{resultado.produto2UltimoTanque.toFixed(2)}
												</strong>{" "}
												L/kg
											</>
										)}
									</p>
								</div>
							)}
						</div>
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
