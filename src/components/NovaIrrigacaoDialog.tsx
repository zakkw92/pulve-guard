import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { getCulturas, addPulverizacao, type Cultura } from "@/lib/db";
import { toast } from "sonner";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  defaultDate: string;
  onSaved: () => void;
}

const PRODUTOS = ["Fungicida", "Herbicida", "Inseticida", "Acaricida", "Adjuvante", "Fertilizante foliar", "Outro"];

export function NovaIrrigacaoDialog({ open, onOpenChange, defaultDate, onSaved }: Props) {
  const [culturaId, setCulturaId] = useState("");
  const [horario, setHorario] = useState("06:00");
  const [produto, setProduto] = useState("");
  const [dosagem, setDosagem] = useState("");
  const [volumeCalda, setVolumeCalda] = useState("");
  const [observacao, setObservacao] = useState("");
  const [culturas, setCulturas] = useState<Cultura[]>([]);
  const [saving, setSaving] = useState(false);
  const [loadingCulturas, setLoadingCulturas] = useState(false);

  useEffect(() => {
    if (open) {
      setLoadingCulturas(true);
      getCulturas()
        .then(setCulturas)
        .catch((e) => { console.error(e); toast.error("Erro ao carregar culturas"); })
        .finally(() => setLoadingCulturas(false));
    }
  }, [open]);

  const handleSave = async () => {
    if (!culturaId) { toast.error("Selecione uma cultura"); return; }
    if (!produto.trim()) { toast.error("Informe o tipo de produto"); return; }
    setSaving(true);
    try {
      await addPulverizacao(culturaId, defaultDate, horario, produto.trim(), dosagem.trim(), volumeCalda.trim(), observacao.trim());
      toast.success("Pulverização agendada!");
      setCulturaId(""); setHorario("06:00"); setProduto(""); setDosagem(""); setVolumeCalda(""); setObservacao("");
      onOpenChange(false);
      onSaved();
    } catch { toast.error("Erro ao salvar"); }
    finally { setSaving(false); }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[85vh] overflow-y-auto">
        <DialogHeader><DialogTitle>Agendar Pulverização</DialogTitle></DialogHeader>
        <div className="space-y-4">
          <div>
            <Label>Cultura</Label>
            {loadingCulturas ? (
              <p className="text-sm text-muted-foreground mt-1">Carregando culturas...</p>
            ) : culturas.length === 0 ? (
              <p className="text-sm text-muted-foreground mt-1">Cadastre uma cultura primeiro na aba "Culturas"</p>
            ) : (
              <Select value={culturaId} onValueChange={setCulturaId}>
                <SelectTrigger><SelectValue placeholder="Selecione a cultura" /></SelectTrigger>
                <SelectContent>
                  {culturas.map(c => (
                    <SelectItem key={c.id} value={c.id}>
                      <div className="flex items-center gap-2">
                        <div className="h-3 w-3 rounded-full" style={{ backgroundColor: c.cor }} />
                        {c.nome}
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          </div>
          <div>
            <Label>Tipo de Produto</Label>
            <Select value={produto} onValueChange={setProduto}>
              <SelectTrigger><SelectValue placeholder="Selecione o produto" /></SelectTrigger>
              <SelectContent>{PRODUTOS.map(p => <SelectItem key={p} value={p}>{p}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div><Label>Dosagem (L/ha ou g/ha)</Label><Input placeholder="Ex: 2,5 L/ha" value={dosagem} onChange={e => setDosagem(e.target.value)} maxLength={30} /></div>
            <div><Label>Volume de calda (L/ha)</Label><Input placeholder="Ex: 150 L/ha" value={volumeCalda} onChange={e => setVolumeCalda(e.target.value)} maxLength={30} /></div>
          </div>
          <div><Label>Horário</Label><Input type="time" value={horario} onChange={e => setHorario(e.target.value)} /></div>
          <div><Label>Observação (opcional)</Label><Input placeholder="Ex: Condições climáticas favoráveis..." value={observacao} onChange={e => setObservacao(e.target.value)} maxLength={200} /></div>
          <Button onClick={handleSave} className="w-full" disabled={!culturaId || !produto || culturas.length === 0 || saving}>{saving ? "Salvando..." : "Salvar"}</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
