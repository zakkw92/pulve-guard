import { useEffect, useState, useCallback } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { SprayCan, Check, Trash2, ListX } from "lucide-react";
import { getPulverizacoes, getCulturas, togglePulverizacao, deletePulverizacao, type Pulverizacao, type Cultura } from "@/lib/db";
import { format, parseISO } from "date-fns";
import { ptBR } from "date-fns/locale";
import { toast } from "sonner";

export default function HistoricoPage() {
  const [pulverizacoes, setPulverizacoes] = useState<Pulverizacao[]>([]);
  const [culturas, setCulturas] = useState<Cultura[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      const [p, c] = await Promise.all([getPulverizacoes(), getCulturas()]);
      setPulverizacoes(p);
      setCulturas(c);
    } catch { toast.error("Erro ao carregar histórico"); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { load(); }, [load]);

  const getCultura = (id: string) => culturas.find(c => c.id === id);

  const handleToggle = async (p: Pulverizacao) => {
    try { await togglePulverizacao(p.id, p.concluida); load(); }
    catch { toast.error("Erro"); }
  };
  const handleDelete = async (id: string) => {
    try { await deletePulverizacao(id); load(); }
    catch { toast.error("Erro"); }
  };

  if (loading) {
    return <div className="flex justify-center py-12"><div className="animate-spin h-8 w-8 border-4 border-primary border-t-transparent rounded-full" /></div>;
  }

  if (pulverizacoes.length === 0) {
    return <Card><CardContent className="py-12 text-center"><ListX className="mx-auto h-10 w-10 text-muted-foreground/50 mb-2" /><p className="text-muted-foreground text-sm">Nenhuma pulverização registrada</p></CardContent></Card>;
  }

  return (
    <div className="space-y-3">
      {pulverizacoes.map(irr => {
        const cultura = getCultura(irr.cultura_id);
        return (
          <Card key={irr.id} className={irr.concluida ? "opacity-70" : ""}>
            <CardContent className="p-4 flex items-center gap-3">
              <div className="h-10 w-10 rounded-full flex items-center justify-center shrink-0" style={{ backgroundColor: cultura?.cor || "hsl(var(--primary))" }}>
                <SprayCan className="h-5 w-5 text-primary-foreground" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-1.5">
                  <p className="font-semibold text-sm text-foreground">{cultura?.nome || "Cultura"}</p>
                  {irr.produto && <span className="text-xs bg-secondary text-secondary-foreground px-1.5 py-0.5 rounded">{irr.produto}</span>}
                </div>
                <p className="text-xs text-muted-foreground">
                  {format(parseISO(irr.data), "dd/MM/yyyy", { locale: ptBR })} às {irr.horario.slice(0, 5)}
                  {irr.dosagem && ` • ${irr.dosagem}`}
                  {irr.volume_calda && ` • Calda: ${irr.volume_calda}`}
                </p>
                {irr.observacao && <p className="text-xs text-muted-foreground mt-0.5">{irr.observacao}</p>}
              </div>
              {irr.concluida ? (
                <Badge variant="secondary" className="bg-success/15 text-success text-xs shrink-0">Concluída</Badge>
              ) : (
                <Badge variant="secondary" className="bg-warning/15 text-warning text-xs shrink-0">Pendente</Badge>
              )}
              <Button variant="ghost" size="icon" onClick={() => handleToggle(irr)}>
                <Check className={`h-4 w-4 ${irr.concluida ? "text-success" : "text-muted-foreground"}`} />
              </Button>
              <Button variant="ghost" size="icon" onClick={() => handleDelete(irr.id)}>
                <Trash2 className="h-4 w-4 text-destructive" />
              </Button>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
