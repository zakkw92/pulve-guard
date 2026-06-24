import { useState, useEffect, useCallback } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Plus, Trash2, Leaf } from "lucide-react";
import { getCulturas, addCultura, deleteCultura, type Cultura } from "@/lib/db";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { toast } from "sonner";
import "../styles/pages.css";
import "../styles/CulturasPage.css";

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
    return <div className="page-loading"><div className="page-loading__spinner" /></div>;
  }

  return (
    <div className="space-y-6">
      <div className="page-header">
        <h2 className="page-header__title">Minhas Culturas</h2>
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
                <div className="cor-picker">
                  {CORES_OPCOES.map(c => (
                    <button
                      key={c}
                      className={`cor-picker__option ${cor === c ? "cor-picker__option--selected" : "cor-picker__option--unselected"}`}
                      style={{ backgroundColor: c }}
                      onClick={() => setCor(c)}
                    />
                  ))}
                </div>
              </div>
              <Button onClick={handleAdd} className="w-full">Cadastrar</Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {culturas.length === 0 ? (
        <Card><CardContent className="empty-card__content"><Leaf className="empty-card__icon" /><p className="empty-card__text">Nenhuma cultura cadastrada</p><p className="empty-card__subtext">Cadastre suas culturas para começar a agendar pulverizações</p></CardContent></Card>
      ) : (
        <div className="list-space">
          {culturas.map(c => (
            <Card key={c.id}>
              <CardContent className="item-card__content">
                <div className="item-card__avatar" style={{ backgroundColor: c.cor }}>
                  <Leaf className="item-card__avatar-icon" />
                </div>
                <p className="flex-1 font-semibold text-foreground">{c.nome}</p>
                <Button variant="ghost" size="icon" onClick={() => handleDelete(c.id)}>
                  <Trash2 className="trash-icon" />
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
