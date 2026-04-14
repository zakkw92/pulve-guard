import { useState, useEffect, useCallback } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Plus, Trash2, Leaf } from "lucide-react";
import { getCulturas, addCultura, deleteCultura, type Cultura } from "@/lib/db";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { toast } from "sonner";

const CORES_OPCOES = [
  "#1B5E20", "#2E7D32", "#388E3C", "#43A047",
  "#1565C0", "#0277BD", "#00838F",
  "#E65100", "#BF360C", "#4E342E",
  "#6A1B9A", "#AD1457", "#C62828",
];

export default function CulturasPage() {
  const [culturas, setCulturas] = useState<Cultura[]>([]);
  const [nome, setNome] = useState("");
  const [cor, setCor] = useState(CORES_OPCOES[0]);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      setCulturas(await getCulturas());
    } catch { toast.error("Erro ao carregar culturas"); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { load(); }, [load]);

  const handleAdd = async () => {
    if (!nome.trim()) return;
    try {
      await addCultura(nome.trim(), cor);
      setNome(""); setCor(CORES_OPCOES[0]); setDialogOpen(false);
      load();
    } catch { toast.error("Erro ao cadastrar"); }
  };

  const handleDelete = async (id: string) => {
    try { await deleteCultura(id); load(); }
    catch { toast.error("Erro ao deletar"); }
  };

  if (loading) {
    return <div className="flex justify-center py-12"><div className="animate-spin h-8 w-8 border-4 border-primary border-t-transparent rounded-full" /></div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-bold text-foreground">Minhas Culturas</h2>
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button size="sm" className="gap-1"><Plus className="h-4 w-4" />Nova</Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader><DialogTitle>Nova Cultura</DialogTitle></DialogHeader>
            <div className="space-y-4">
              <div>
                <Label>Nome da cultura</Label>
                <Input placeholder="Ex: Soja, Milho, Café..." value={nome} onChange={e => setNome(e.target.value)} maxLength={100} />
              </div>
              <div>
                <Label>Cor</Label>
                <div className="flex flex-wrap gap-2 mt-2">
                  {CORES_OPCOES.map(c => (
                    <button key={c} className={`h-8 w-8 rounded-full border-2 transition-transform ${cor === c ? "scale-110 border-foreground" : "border-transparent"}`} style={{ backgroundColor: c }} onClick={() => setCor(c)} />
                  ))}
                </div>
              </div>
              <Button onClick={handleAdd} className="w-full">Cadastrar</Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {culturas.length === 0 ? (
        <Card><CardContent className="py-8 text-center"><Leaf className="mx-auto h-10 w-10 text-muted-foreground/50 mb-2" /><p className="text-muted-foreground text-sm">Nenhuma cultura cadastrada</p><p className="text-muted-foreground text-xs mt-1">Cadastre suas culturas para começar a agendar pulverizações</p></CardContent></Card>
      ) : (
        <div className="space-y-3">
          {culturas.map(c => (
            <Card key={c.id}>
              <CardContent className="p-4 flex items-center gap-3">
                <div className="h-10 w-10 rounded-full flex items-center justify-center shrink-0" style={{ backgroundColor: c.cor }}>
                  <Leaf className="h-5 w-5 text-primary-foreground" />
                </div>
                <p className="flex-1 font-semibold text-foreground">{c.nome}</p>
                <Button variant="ghost" size="icon" onClick={() => handleDelete(c.id)}>
                  <Trash2 className="h-4 w-4 text-destructive" />
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
