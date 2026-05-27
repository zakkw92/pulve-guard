import { useState, useEffect, useCallback } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Plus, Trash2, MapPin, Link, ChevronDown, ChevronUp } from "lucide-react";
import { getAreas, addArea, deleteArea, getAreaCulturas, addAreaCultura, deleteAreaCultura, getCulturas, type Area, type Cultura, type AreaCultura } from "@/lib/db";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";

export default function AreasPage() {
  const [areas, setAreas] = useState<Area[]>([]);
  const [culturas, setCulturas] = useState<Cultura[]>([]);
  const [nome, setNome] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [expandedArea, setExpandedArea] = useState<string | null>(null);
  const [areaCulturas, setAreaCulturas] = useState<Record<string, (AreaCultura & { cultura: Cultura })[]>>({});

  // Vincular cultura dialog
  const [vincularOpen, setVincularOpen] = useState(false);
  const [vincularAreaId, setVincularAreaId] = useState("");
  const [selectedCultura, setSelectedCultura] = useState("");
  const [selectedAno, setSelectedAno] = useState(new Date().getFullYear().toString());

  const load = useCallback(async () => {
    try {
      const [a, c] = await Promise.all([getAreas(), getCulturas()]);
      setAreas(a);
      setCulturas(c);
    } catch { toast.error("Erro ao carregar áreas"); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { load(); }, [load]);

  const loadAreaCulturas = async (areaId: string) => {
    try {
      const data = await getAreaCulturas(areaId);
      setAreaCulturas(prev => ({ ...prev, [areaId]: data }));
    } catch { toast.error("Erro ao carregar culturas da área"); }
  };

  const toggleExpand = (areaId: string) => {
    if (expandedArea === areaId) {
      setExpandedArea(null);
    } else {
      setExpandedArea(areaId);
      if (!areaCulturas[areaId]) loadAreaCulturas(areaId);
    }
  };

  const handleAdd = async () => {
    if (!nome.trim()) return;
    try {
      await addArea(nome.trim());
      setNome("");
      setDialogOpen(false);
      load();
    } catch { toast.error("Erro ao cadastrar"); }
  };

  const handleDelete = async (id: string) => {
    try { await deleteArea(id); load(); }
    catch { toast.error("Erro ao deletar"); }
  };

  const handleVincular = async () => {
    if (!selectedCultura || !selectedAno) return;
    try {
     await addAreaCultura({
  area_id: vincularAreaId,
  cultura_id: selectedCultura,
  ano: parseInt(selectedAno),
});
      setVincularOpen(false);
      setSelectedCultura("");
      loadAreaCulturas(vincularAreaId);
      toast.success("Cultura vinculada!");
    } catch { toast.error("Erro ao vincular (já existe para este ano?)"); }
  };

  const handleDesvincular = async (id: string, areaId: string) => {
    try {
      await deleteAreaCultura(id);
      loadAreaCulturas(areaId);
    } catch { toast.error("Erro ao desvincular"); }
  };

  const currentYear = new Date().getFullYear();
  const anos = Array.from({ length: 20 }, (_, i) => (currentYear -  + i).toString());

  if (loading) {
    return <div className="flex justify-center py-12"><div className="animate-spin h-8 w-8 border-4 border-primary border-t-transparent rounded-full" /></div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-bold text-foreground">Minhas Áreas</h2>
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button size="sm" className="gap-1"><Plus className="h-4 w-4" />Nova</Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader><DialogTitle>Nova Área</DialogTitle></DialogHeader>
            <div className="space-y-4">
              <div>
                <Label>Nome da área</Label>
                <Input placeholder="Ex: Talhão 1, Pivô Central..." value={nome} onChange={e => setNome(e.target.value)} maxLength={100} />
              </div>
              <Button onClick={handleAdd} className="w-full">Cadastrar</Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {areas.length === 0 ? (
        <Card><CardContent className="py-8 text-center"><MapPin className="mx-auto h-10 w-10 text-muted-foreground/50 mb-2" /><p className="text-muted-foreground text-sm">Nenhuma área cadastrada</p><p className="text-muted-foreground text-xs mt-1">Cadastre suas áreas e vincule culturas a elas</p></CardContent></Card>
      ) : (
        <div className="space-y-3">
          {areas.map(area => (
            <Card key={area.id}>
              <CardContent className="p-4">
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 rounded-full bg-primary flex items-center justify-center shrink-0">
                    <MapPin className="h-5 w-5 text-primary-foreground" />
                  </div>
                  <button className="flex-1 text-left" onClick={() => toggleExpand(area.id)}>
                    <p className="font-semibold text-foreground">{area.nome}</p>
                    <p className="text-xs text-muted-foreground">
                      {areaCulturas[area.id] ? `${areaCulturas[area.id].length} cultura(s) vinculada(s)` : "Toque para ver culturas"}
                    </p>
                  </button>
                  {expandedArea === area.id ? <ChevronUp className="h-4 w-4 text-muted-foreground" /> : <ChevronDown className="h-4 w-4 text-muted-foreground" />}
                  <Button variant="ghost" size="icon" onClick={() => handleDelete(area.id)}>
                    <Trash2 className="h-4 w-4 text-destructive" />
                  </Button>
                </div>

                {expandedArea === area.id && (
                  <div className="mt-4 pl-13 space-y-2">
                    {(areaCulturas[area.id] ?? []).map(ac => (
                      <div key={ac.id} className="flex items-center gap-2 bg-muted/50 rounded-lg px-3 py-2">
                        <div className="h-6 w-6 rounded-full shrink-0" style={{ backgroundColor: ac.cultura.cor }} />
                        <span className="flex-1 text-sm text-foreground">{ac.cultura.nome}</span>
                        <span className="text-xs text-muted-foreground">{ac.ano}</span>
                        <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => handleDesvincular(ac.id, area.id)}>
                          <Trash2 className="h-3 w-3 text-destructive" />
                        </Button>
                      </div>
                    ))}
                    <Button
                      variant="outline"
                      size="sm"
                      className="gap-1 w-full"
                      onClick={() => { setVincularAreaId(area.id); setVincularOpen(true); }}
                    >
                      <Link className="h-3 w-3" />Vincular cultura
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Dialog vincular cultura */}
      <Dialog open={vincularOpen} onOpenChange={setVincularOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Vincular Cultura</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>Cultura</Label>
              <Select value={selectedCultura} onValueChange={setSelectedCultura}>
                <SelectTrigger><SelectValue placeholder="Selecione..." /></SelectTrigger>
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
            </div>
            <div>
              <Label>Ano</Label>
              <Select value={selectedAno} onValueChange={setSelectedAno}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {anos.map(a => <SelectItem key={a} value={a}>{a}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <Button onClick={handleVincular} className="w-full" disabled={!selectedCultura}>Vincular</Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
