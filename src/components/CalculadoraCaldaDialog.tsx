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
import jsPDF from "jspdf";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";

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
    const [areaHa, setAreaHa] = useState<string>("32");
    const [volumePorHectare, setVolumePorHectare] = useState<string>("150");
    
    // Estados para os nomes dos produtos
    const [nomeProduto1, setNomeProduto1] = useState<string>("HEAT");
    const [dosagemProduto1Ha, setDosagemProduto1Ha] = useState<string>("0.050");
    
    const [nomeProduto2, setNomeProduto2] = useState<string>("AMINOL 806");
    const [dosagemProduto2Ha, setDosagemProduto2Ha] = useState<string>("0.600");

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

    const handleDownloadPDF = () => {
        const doc = new jsPDF();
        const dataAtual = format(new Date(), "dd 'de' MMMM 'de' yyyy 'às' HH:mm", { locale: ptBR });

        doc.setFont("helvetica", "bold");
        doc.setFontSize(20);
        doc.text("Pulve Guard - Relatório de Calda", 20, 20);
        
        doc.setFont("helvetica", "normal");
        doc.setFontSize(11);
        doc.text(`Data: ${dataAtual}`, 20, 30);
        doc.line(20, 35, 190, 35);

        doc.setFont("helvetica", "bold");
        doc.setFontSize(14);
        doc.text("Configurações do Talhão", 20, 45);
        doc.setFont("helvetica", "normal");
        doc.setFontSize(12);
        doc.text(`Área: ${areaHa} ha`, 20, 55);
        doc.text(`Volume de Calda: ${volumePorHectare} L/ha`, 20, 62);
        doc.text(`Capacidade Tanque: ${capacidadeTanque} L`, 20, 69);

        doc.setFont("helvetica", "bold");
        doc.setFontSize(14);
        doc.text("Resultado da Preparação", 20, 81);
        doc.setFont("helvetica", "normal");
        doc.setFontSize(12);
        doc.text(`Volume Total de Água: ${resultado.volumeTotalAgua.toLocaleString("pt-BR")} L`, 20, 91);
        
        // Exibindo os nomes personalizados e os totais calculados
        let posY = 98;
        doc.text(`• ${nomeProduto1 || "Produto 1"}: ${dosagemProduto1Ha} L/kg por ha (Total: ${resultado.produto1Total.toFixed(2)} L/kg)`, 20, posY);
        
        if (Number(dosagemProduto2Ha) > 0) {
            posY += 7;
            doc.text(`• ${nomeProduto2 || "Produto 2"}: ${dosagemProduto2Ha} L/kg por ha (Total: ${resultado.produto2Total.toFixed(2)} L/kg)`, 20, posY);
        }

        posY += 10;
        doc.text(`Abastecimentos Necessários: ${resultado.numeroTanques} tanque(s)`, 20, posY);

        doc.setFontSize(10);
        doc.text("Pulve Guard - Gerado automaticamente pelo sistema", 20, 280);

        doc.save(`Relatorio_Calda_${format(new Date(), "dd-MM-yyyy")}.pdf`);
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
                            <Input type="number" value={areaHa} onChange={(e) => setAreaHa(e.target.value)} />
                        </div>
                        <div>
                            <Label className="text-xs">Taxa de Calda/Taxa de Aplicação (L/ha)</Label>
                            <Input type="number" value={volumePorHectare} onChange={(e) => setVolumePorHectare(e.target.value)} />
                        </div>

                        {/* Produto 1 (Nome + Dose) */}
                        <div>
                            <Label className="text-xs">Nome do Produto 1</Label>
                            <Input type="text" value={nomeProduto1} onChange={(e) => setNomeProduto1(e.target.value)} placeholder="Ex: HEAT" />
                        </div>
                        <div>
                            <Label className="text-xs">Dose Produto 1 (L/ha ou kg/ha)</Label>
                            <Input type="number" step="0.001" value={dosagemProduto1Ha} onChange={(e) => setDosagemProduto1Ha(e.target.value)} />
                        </div>

                        {/* Produto 2 (Nome + Dose) */}
                        <div>
                            <Label className="text-xs">Nome do Produto 2 (Opcional)</Label>
                            <Input type="text" value={nomeProduto2} onChange={(e) => setNomeProduto2(e.target.value)} placeholder="Ex: AMINOL 806" />
                        </div>
                        <div>
                            <Label className="text-xs">Dose Produto 2 (Opcional)</Label>
                            <Input type="number" step="0.001" value={dosagemProduto2Ha} onChange={(e) => setDosagemProduto2Ha(e.target.value)} />
                        </div>

                        <div className="col-span-2">
                            <Label className="text-xs">Tanque do Pulverizador (L)</Label>
                            <Input type="number" value={capacidadeTanque} onChange={(e) => setCapacidadeTanque(e.target.value)} />
                        </div>
                    </div>

                    {resultado.numeroTanques > 0 && (
                        <div className="rounded-xl bg-muted/50 p-4 border space-y-3">
                            <h4 className="text-sm font-semibold text-primary flex items-center gap-1.5">
                                <Layers className="h-4 w-4" /> Resultado da Preparação
                            </h4>
                            <div className="grid grid-cols-2 gap-3 text-sm">
                                <div className="bg-background p-2.5 rounded-lg border">
                                    <span className="text-xs text-muted-foreground block">Volume de Água</span>
                                    <strong className="text-primary">{resultado.volumeTotalAgua.toLocaleString("pt-BR")} L</strong>
                                </div>
                                <div className="bg-background p-2.5 rounded-lg border">
                                    <span className="text-xs text-muted-foreground block">Abastecimentos</span>
                                    <strong className="text-foreground">{resultado.numeroTanques} tanque(s)</strong>
                                </div>
                            </div>
                        </div>
                    )}
                </div>

                <DialogFooter className="flex items-center justify-between sm:justify-between w-full pt-4 border-t">
                    <Button variant="outline" className="gap-2 text-primary" onClick={handleDownloadPDF}>
                        <FileText className="h-4 w-4" /> Recomendação de calda em PDF
                    </Button>
                    <div className="flex gap-2">
                        <Button variant="outline" onClick={() => onOpenChange(false)}>Fechar</Button>
                        {onApplyResults && (
                            <Button onClick={handleApply} className="gap-2"><Check className="h-4 w-4" /> Usar no Agendamento</Button>
                        )}
                    </div>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}