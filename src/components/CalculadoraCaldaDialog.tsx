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
import { Calculator, Droplet, Container, Layers, Check, FileText } from "lucide-react";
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
    const [volumePorHectare, setVolumePorHectare] = useState<string>("150");
    const [dosagemProduto1Ha, setDosagemProduto1Ha] = useState<string>("1.5");
    const [dosagemProduto2Ha, setDosagemProduto2Ha] = useState<string>("0");
    const [capacidadeTanque, setCapacidadeTanque] = useState<string>("2000");

    const resultado = useMemo(() => {
        return calcularCalda({
            areaHa: Number(areaHa) || 0,
            volumePorHectare: Number(volumePorHectare) || 0,
            dosagemProduto1Ha: Number(dosagemProduto1Ha) || 0,
            dosagemProduto2Ha: Number(dosagemProduto2Ha) || 0,
            capacidadeTanque: Number(capacidadeTanque) || 0,
        });
    }, [areaHa, volumePorHectare, dosagemProduto1Ha, dosagemProduto2Ha, capacidadeTanque]);

    const handleApply = () => {
        if (onApplyResults) {
            let dosagemTexto = `P1: ${dosagemProduto1Ha} L/ha`;
            if (Number(dosagemProduto2Ha) > 0) {
                dosagemTexto += ` | P2: ${dosagemProduto2Ha} L/ha`;
            }

            onApplyResults({
                volumeCalda: `${resultado.volumeTotalAgua.toLocaleString("pt-BR")} L`,
                dosagem: dosagemTexto,
            });
        }
        onOpenChange(false);
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl p-6">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2 text-xl">
                        <Calculator className="h-5 w-5 text-primary" />
                        Calculadora de Tanque e Calda
                    </DialogTitle>
                </DialogHeader>

                <div className="space-y-4 py-2">
                    <div className="grid grid-cols-2 gap-3">
                        <div>
                            <Label className="text-xs">Área do Talhão (ha)</Label>
                            <Input
                                type="number"
                                placeholder="Ex: 50"
                                value={areaHa}
                                onChange={(e) => setAreaHa(e.target.value)}
                            />
                        </div>
                        <div>
                            <Label className="text-xs">Volume por Hectare (L/ha)</Label>
                            <Input
                                type="number"
                                placeholder="Ex: 100"
                                value={volumePorHectare}
                                onChange={(e) => setVolumePorHectare(e.target.value)}
                            />
                        </div>
                        <div>
                            <Label className="text-xs">Dose Produto 1 (L/ha ou kg/ha)</Label>
                            <Input
                                type="number"
                                step="0.1"
                                placeholder="Ex: 1.5"
                                value={dosagemProduto1Ha}
                                onChange={(e) => setDosagemProduto1Ha(e.target.value)}
                            />
                        </div>
                        <div>
                            <Label className="text-xs">Dose Produto 2 (Opcional)</Label>
                            <Input
                                type="number"
                                step="0.1"
                                placeholder="Ex: 0"
                                value={dosagemProduto2Ha}
                                onChange={(e) => setDosagemProduto2Ha(e.target.value)}
                            />
                        </div>
                        <div className="col-span-2">
                            <Label className="text-xs">Tanque do Pulverizador (L)</Label>
                            <Input
                                type="number"
                                placeholder="Ex: 2000"
                                value={capacidadeTanque}
                                onChange={(e) => setCapacidadeTanque(e.target.value)}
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
                                        Volume de Água
                                    </span>
                                    <strong className="text-base text-primary flex items-center gap-1">
                                        <Droplet className="h-4 w-4" />
                                        {resultado.volumeTotalAgua.toLocaleString("pt-BR")} L
                                    </strong>
                                </div>

                                <div className="bg-background p-2.5 rounded-lg border">
                                    <span className="text-xs text-muted-foreground block">
                                        Total de Produtos
                                    </span>
                                    <strong className="text-sm text-foreground block">
                                        P1: {resultado.produto1Total.toFixed(2)} L/kg
                                    </strong>
                                    {resultado.produto2Total > 0 && (
                                        <strong className="text-sm text-foreground block">
                                            P2: {resultado.produto2Total.toFixed(2)} L/kg
                                        </strong>
                                    )}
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
                                    {resultado.produto1PorTanqueCheio.toFixed(2)} L/kg (P1)
                                    {resultado.produto2PorTanqueCheio > 0 && ` + ${resultado.produto2PorTanqueCheio.toFixed(2)} L/kg (P2)`}
                                </p>

                                {resultado.temTanqueFracionado && (
                                    <p className="text-xs text-amber-600 font-medium dark:text-amber-400 mt-1">
                                        • <strong>Último tanque parcial:</strong>{" "}
                                        {resultado.volumeUltimoTanque} L de água + {resultado.produto1UltimoTanque.toFixed(2)} L/kg (P1)
                                        {resultado.produto2UltimoTanque > 0 && ` + ${resultado.produto2UltimoTanque.toFixed(2)} L/kg (P2)`}
                                    </p>
                                )}
                            </div>
                        </div>
                    )}
                </div>

                <DialogFooter className="flex items-center justify-between sm:justify-between w-full">
                    {/* Botão de Recomendação em PDF */}
                    <Button
                        variant="outline"
                        className="gap-2 text-primary border-primary/30 hover:bg-primary/10"
                        onClick={() => window.print()}
                    >
                        <FileText className="h-4 w-4" />
                        Recomendação de calda em PDF
                    </Button>

                    <div className="flex items-center gap-2">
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
                    </div>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}