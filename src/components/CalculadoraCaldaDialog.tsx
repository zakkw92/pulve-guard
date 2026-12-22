import { useState, useMemo } from "react";
import {
	Dialog,
	DialogContent,
	DialogHeader,
	DialogTitle,
	DialogFooter,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Calculator, Check, FileText, Layers } from "lucide-react";
import { calcularCalda } from "@/lib/calculoCalda";
import "../styles/CalculadoraCaldaDialog.css";

interface CalculadoraCaldaDialogProps {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	onApplyResults?: (data: {
		volumeCalda: string;
		dosagem: string;
		produto1Total?: number;
	}) => void;
}

export function CalculadoraCaldaDialog({
	open,
	onOpenChange,
	onApplyResults,
}: CalculadoraCaldaDialogProps) {
	const [areaHa, setAreaHa] = useState<string>("");
	const [volumePorHectare, setVolumePorHectare] = useState<string>("");

	const [nomeProduto1, setNomeProduto1] = useState<string>("");
	const [dosagemProduto1Ha, setDosagemProduto1Ha] = useState<string>("");

	const [nomeProduto2, setNomeProduto2] = useState<string>("");
	const [dosagemProduto2Ha, setDosagemProduto2Ha] = useState<string>("");

	const [capacidadeTanque, setCapacidadeTanque] = useState<string>("");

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
			if (Number(dosagemProduto2Ha) > 0) {
				dosagemTexto += ` | ${nomeProduto2 || "P2"}: ${dosagemProduto2Ha} L/ha`;
			}
			onApplyResults({
				volumeCalda: `${resultado.volumeTotalAgua.toLocaleString("pt-BR")} L`,
				dosagem: dosagemTexto,
				produto1Total: resultado.produto1Total,
			});
		}
		onOpenChange(false);
	};

	return (
		<Dialog open={open} onOpenChange={onOpenChange}>
			<DialogContent className="calculadora-dialog-content">
				<DialogHeader>
					<DialogTitle className="calculadora-dialog-header">
						<Calculator className="calculadora-dialog-icon" />
						Calculadora de Tanque e Calda
					</DialogTitle>
				</DialogHeader>

				<div className="space-y-4 py-2">
					<div className="calculadora-form-grid">
						<div className="calculadora-form-group">
							<Label className="calculadora-form-label">
								Área do Talhão (ha)
							</Label>
							<Input
								type="number"
								value={areaHa}
								onChange={(e) => setAreaHa(e.target.value)}
								className="calculadora-form-input"
							/>
						</div>
						<div className="calculadora-form-group">
							<Label className="calculadora-form-label">
								Taxa de Calda/Taxa de Aplicação (L/ha)
							</Label>
							<Input
								type="number"
								value={volumePorHectare}
								onChange={(e) =>
									setVolumePorHectare(e.target.value)
								}
								className="calculadora-form-input"
							/>
						</div>

						<div className="calculadora-form-group">
							<Label className="calculadora-form-label">
								Nome do Produto 1
							</Label>
							<Input
								type="text"
								value={nomeProduto1}
								onChange={(e) =>
									setNomeProduto1(e.target.value)
								}
								placeholder="Ex: HEAT"
								className="calculadora-form-input"
							/>
						</div>
						<div className="calculadora-form-group">
							<Label className="calculadora-form-label">
								Dose Produto 1 (L/ha ou kg/ha)
							</Label>
							<Input
								type="number"
								step="0.001"
								value={dosagemProduto1Ha}
								onChange={(e) =>
									setDosagemProduto1Ha(e.target.value)
								}
								className="calculadora-form-input"
							/>
						</div>

						<div className="calculadora-form-group">
							<Label className="calculadora-form-label">
								Nome do Produto 2 (Opcional)
							</Label>
							<Input
								type="text"
								value={nomeProduto2}
								onChange={(e) =>
									setNomeProduto2(e.target.value)
								}
								placeholder="Ex: AMINOL 806"
								className="calculadora-form-input"
							/>
						</div>
						<div className="calculadora-form-group">
							<Label className="calculadora-form-label">
								Dose Produto 2 (Opcional)
							</Label>
							<Input
								type="number"
								step="0.001"
								value={dosagemProduto2Ha}
								onChange={(e) =>
									setDosagemProduto2Ha(e.target.value)
								}
								className="calculadora-form-input"
							/>
						</div>

						<div className="calculadora-form-group calculadora-form-fullwidth">
							<Label className="calculadora-form-label">
								Tanque do Pulverizador (L)
							</Label>
							<Input
								type="number"
								value={capacidadeTanque}
								onChange={(e) =>
									setCapacidadeTanque(e.target.value)
								}
								className="calculadora-form-input"
							/>
						</div>
					</div>

					{resultado.numeroTanques > 0 && (
						<div className="calculadora-resultado-container">
							<h4 className="calculadora-resultado-header">
								<Layers className="h-4 w-4" /> Resultado da
								Preparação
							</h4>
							<div className="calculadora-resultado-grid">
								<div className="calculadora-resultado-card">
									<span className="calculadora-resultado-label">
										Volume de Água
									</span>
									<strong className="calculadora-resultado-value calculadora-resultado-value--primary">
										{resultado.volumeTotalAgua.toLocaleString(
											"pt-BR",
										)}{" "}
										L
									</strong>
								</div>
								<div className="calculadora-resultado-card">
									<span className="calculadora-resultado-label">
										Abastecimentos
									</span>
									<strong className="calculadora-resultado-value">
										{resultado.numeroTanques} tanque(s)
									</strong>
								</div>
							</div>
						</div>
					)}
				</div>

				<DialogFooter className="calculadora-dialog-footer">
					<Button
						variant="outline"
						className="calculadora-button-pdf"
						onClick={handleDownloadPDF}
					>
						<FileText className="h-4 w-4" /> Recomendação de calda
						em PDF
					</Button>
					<div className="calculadora-button-group">
						<Button
							variant="outline"
							onClick={() => onOpenChange(false)}
						>
							Fechar
						</Button>
						{onApplyResults && (
							<Button onClick={handleApply} className="gap-2">
								<Check className="h-4 w-4" /> Usar no
								Agendamento
							</Button>
						)}
					</div>
				</DialogFooter>
			</DialogContent>
		</Dialog>
	);
}
