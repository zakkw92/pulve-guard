import { useEffect, useState, useCallback } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { SprayCan, Check, Trash2, ListX } from "lucide-react";
import { getPulverizacoes, getCulturas, togglePulverizacao, deletePulverizacao, type Pulverizacao, type Cultura } from "@/lib/db";
import { format, parseISO } from "date-fns";
import { ptBR } from "date-fns/locale";
import { toast } from "sonner";
import "../styles/pages.css";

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
    return <div className="page-loading"><div className="page-loading__spinner" /></div>;
  }

  if (pulverizacoes.length === 0) {
    return <Card><CardContent className="empty-card__content" style={{ paddingTop: "3rem", paddingBottom: "3rem" }}><ListX className="empty-card__icon" /><p className="empty-card__text">Nenhuma pulverização registrada</p></CardContent></Card>;
  }

  return (
    <div className="list-space">
      {pulverizacoes.map(irr => {
        const cultura = getCultura(irr.cultura_id);
        return (
          <Card key={irr.id} className={irr.concluida ? "item-card--done" : ""}>
            <CardContent className="item-card__content">
              <div className="item-card__avatar" style={{ backgroundColor: cultura?.cor || "hsl(var(--primary))" }}>
                <SprayCan className="item-card__avatar-icon" />
              </div>
              <div className="item-card__body">
                <div className="item-card__body-row">
                  <p className="item-card__name">{cultura?.nome || "Cultura"}</p>
                  {irr.produto && <span className="item-card__tag">{irr.produto}</span>}
                </div>
                <p className="item-card__meta">
                  {format(parseISO(irr.data), "dd/MM/yyyy", { locale: ptBR })} às {irr.horario.slice(0, 5)}
                  {irr.dosagem && ` • ${irr.dosagem}`}
                  {irr.volume_calda && ` • Calda: ${irr.volume_calda}`}
                </p>
                {irr.observacao && <p className="item-card__obs">{irr.observacao}</p>}
              </div>
              {irr.concluida ? (
                <Badge variant="secondary" className="badge-success shrink-0">Concluída</Badge>
              ) : (
                <Badge variant="secondary" className="badge-warning shrink-0">Pendente</Badge>
              )}
              <Button variant="ghost" size="icon" onClick={() => handleToggle(irr)}>
                <Check className={irr.concluida ? "check-icon--done" : "check-icon--pending"} />
              </Button>
              <Button variant="ghost" size="icon" onClick={() => handleDelete(irr.id)}>
                <Trash2 className="trash-icon" />
              </Button>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
