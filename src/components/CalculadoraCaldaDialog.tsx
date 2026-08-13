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
import { Calculator, Droplet, Container, Layers, Check } from "lucide-react";
import { calcularCalda } from "@/lib/calculoCalda";

interface CalculadoraCaldaDialogProps {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	onApplyResults?: (data: { volumeCalda: string; dosagem: string }) => void;
}

export function CalculadoraCaldaDialog({
	open,
	onOpenChange,
	onApplyResults,
}: CalculadoraCaldaDialogProps) {
	const [areaHa, setAreaHa] = useState<string>("10");
	const [volumeCaldaHa, setVolumeCaldaHa] = useState<string>("150");
	const [dosagemHa, setDosagemHa] = useState<string>("1.5");
	const [capacidadeTanque, setCapacidadeTanque] = useState<string>("2000");

	const resultado = useMemo(() => {
		return calcularCalda({
			areaHa: Number(areaHa) || 0,
			volumeCaldaHa: Number(volumeCaldaHa) || 0,
			dosagemHa: Number(dosagemHa) || 0,
			capacidadeTanque: Number(capacidadeTanque) || 0,
		});
	}, [areaHa, volumeCaldaHa, dosagemHa, capacidadeTanque]);

	const handleApply = () => {
		if (onApplyResults) {
			onApplyResults({
				volumeCalda: `${resultado.volumeTotalCalda.toLocaleString("pt-BR")} L`,
				dosagem: `${dosagemHa} L/ha (Total: ${resultado.produtoTotal.toFixed(2)} L)`,
			});
		}
		onOpenChange(false);
	};

	return (
		<Dialog open={open} onOpenChange={onOpenChange}>
			<DialogContent className="max-w-lg rounded-2xl">
				<DialogHeader>
					<DialogTitle className="flex items-center gap-2 text-xl">
						<Calculator className="h-5 w-5 text-primary" />
						Calculadora de Tanque e Calda
					</DialogTitle>
				</DialogHeader>

				<div className="space-y-4 py-2">
					<div className="grid grid-cols-2 gap-3">
						<div>
							<Label className="text-xs">
								Área do Talhão (ha)
							</Label>
							<Input
								type="number"
								placeholder="Ex: 50"
								value={areaHa}
								onChange={(e) => setAreaHa(e.target.value)}
							/>
						</div>
						<div>
							<Label className="text-xs">
								Taxa de Calda (L/ha)
							</Label>
							<Input
								type="number"
								placeholder="Ex: 100"
								value={volumeCaldaHa}
								onChange={(e) =>
									setVolumeCaldaHa(e.target.value)
								}
							/>
						</div>
						<div>
							<Label className="text-xs">
								Dose do Produto (L/ha ou kg/ha)
							</Label>
							<Input
								type="number"
								step="0.1"
								placeholder="Ex: 1.5"
								value={dosagemHa}
								onChange={(e) => setDosagemHa(e.target.value)}
							/>
						</div>
						<div>
							<Label className="text-xs">
								Tanque do Pulverizador (L)
							</Label>
							<Input
								type="number"
								placeholder="Ex: 2000"
								value={capacidadeTanque}
								onChange={(e) =>
									setCapacidadeTanque(e.target.value)
								}
							/>
						</div>
					</div>

					{resultado.numeroTanques > 0 && (
						<div className="rounded-xl bg-muted/50 p-4 space-y-3 border">
							<h4 className="text-sm font-semibold text-foreground flex items-center gap-1.5">
								<Layers className="h-4 w-4 text-primary" />{" "}
								Resultado da Preparação
							</h4>

							<div className="grid grid-cols-2 gap-3 text-sm">
								<div className="bg-background p-2.5 rounded-lg border">
									<span className="text-xs text-muted-foreground block">
										Volume Total
									</span>
									<strong className="text-base text-primary flex items-center gap-1">
										<Droplet className="h-4 w-4" />
										{resultado.volumeTotalCalda.toLocaleString(
											"pt-BR",
										)}{" "}
										L
									</strong>
								</div>

								<div className="bg-background p-2.5 rounded-lg border">
									<span className="text-xs text-muted-foreground block">
										Total de Produto
									</span>
									<strong className="text-base text-foreground">
										{resultado.produtoTotal.toFixed(2)} L/kg
									</strong>
								</div>
							</div>

							<div className="bg-primary/10 border border-primary/20 p-3 rounded-lg space-y-1">
								<div className="flex items-center justify-between text-primary font-semibold">
									<span className="flex items-center gap-1">
										<Container className="h-4 w-4" />{" "}
										Abastecimentos Necessários:
									</span>
									<span className="text-lg">
										{resultado.numeroTanques} tanque(s)
									</span>
								</div>

								<p className="text-xs text-muted-foreground">
									• <strong>Tanque cheio:</strong>{" "}
									{resultado.produtoPorTanqueCheio.toFixed(2)}{" "}
									L/kg de produto por tanque.
								</p>

								{resultado.temTanqueFracionado && (
									<p className="text-xs text-amber-600 font-medium dark:text-amber-400">
										•{" "}
										<strong>Último tanque parcial:</strong>{" "}
										{resultado.volumeUltimoTanque} L de água
										+{" "}
										{resultado.produtoUltimoTanque.toFixed(
											2,
										)}{" "}
										L/kg de produto.
									</p>
								)}
							</div>
						</div>
					)}
				</div>

				<DialogFooter>
					<Button
						variant="outline"
						onClick={() => onOpenChange(false)}
					>
						Fechar
					</Button>
					{onApplyResults && (
						<Button onClick={handleApply} className="gap-2">
							<Check className="h-4 w-4" /> Usar no Agendamento
						</Button>
					)}
				</DialogFooter>
			</DialogContent>
		</Dialog>
	);
}
