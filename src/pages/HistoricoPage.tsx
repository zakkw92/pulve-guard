import { useEffect, useState, useCallback, useMemo } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { SprayCan, Check, Trash2, ListX } from "lucide-react";
import { getPulverizacoes, getCulturas, togglePulverizacao, deletePulverizacao, type Pulverizacao, type Cultura } from "@/lib/db";
import { OFFLINE_SYNCED_EVENT } from "@/lib/offlineSync";
import { format, parseISO } from "date-fns";
import { ptBR } from "date-fns/locale";
import { toast } from "sonner";
import "../styles/pages.css";
import "../styles/HistoricoPage.css";

type Filtro = "todos" | "concluidas" | "pendentes";

export default function HistoricoPage() {
  const [pulverizacoes, setPulverizacoes] = useState<Pulverizacao[]>([]);
  const [culturas, setCulturas] = useState<Cultura[]>([]);
  const [filtro, setFiltro] = useState<Filtro>("todos");
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      const [p, c] = await Promise.all([getPulverizacoes(), getCulturas()]);
      setPulverizacoes(p);
      setCulturas(c);
    } catch { toast.error("Erro ao carregar histórico"); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => {
    load();
    window.addEventListener(OFFLINE_SYNCED_EVENT, load);
    return () => window.removeEventListener(OFFLINE_SYNCED_EVENT, load);
  }, [load]);

  const culturasMap = useMemo(
    () => new Map(culturas.map((c) => [c.id, c])),
    [culturas],
  );
  const getCultura = (id: string) => culturasMap.get(id);

  const handleToggle = async (p: Pulverizacao) => {
    try {
      const { offlineQueued } = await togglePulverizacao(p.id, p.concluida);
      if (offlineQueued) {
        toast.info("Salvo no aparelho — sincroniza quando voltar o sinal.");
      }
      load();
    } catch {
      toast.error("Erro");
    }
  };

  const handleDelete = async (id: string) => {
    try { await deletePulverizacao(id); load(); }
    catch { toast.error("Erro"); }
  };

  const pendentes = pulverizacoes.filter(p => !p.concluida).length;

  const filtered = pulverizacoes.filter(p => {
    if (filtro === "concluidas") return p.concluida;
    if (filtro === "pendentes") return !p.concluida;
    return true;
  });

  if (loading) {
    return <div className="page-loading"><div className="page-loading__spinner" /></div>;
  }

  return (
    <div className="space-y-6">
      {/* Hero */}
      <div className="historico-hero">
        <div>
          <h2 className="historico-hero__title">Histórico</h2>
          <p className="historico-hero__subtitle">
            {pulverizacoes.length} registro{pulverizacoes.length !== 1 ? "s" : ""}
            {pendentes > 0 && <span className="historico-hero__badge">{pendentes} pendente{pendentes !== 1 ? "s" : ""}</span>}
          </p>
        </div>

        {/* Filtros */}
        <div className="historico-filtros">
          {(["todos", "concluidas", "pendentes"] as Filtro[]).map(f => (
            <button
              key={f}
              onClick={() => setFiltro(f)}
              className={`historico-filtro ${filtro === f ? "historico-filtro--active" : ""}`}
            >
              {f === "todos" ? "Todos" : f === "concluidas" ? "Concluídas" : "Pendentes"}
            </button>
          ))}
        </div>
      </div>

      {/* Lista */}
      {filtered.length === 0 ? (
        <Card className="rounded-2xl">
          <CardContent className="historico-empty">
            <div className="historico-empty__icon-wrap">
              <ListX className="historico-empty__icon" />
            </div>
            <p className="historico-empty__title">Nenhum registro encontrado</p>
            <p className="historico-empty__sub">Não há pulverizações para o filtro selecionado.</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {filtered.map(irr => {
            const cultura = getCultura(irr.cultura_id);
            const cor = cultura?.cor || "hsl(var(--primary))";
            return (
              <Card key={irr.id} className={`historico-card ${irr.concluida ? "historico-card--done" : ""}`}>
                <div className="historico-card__border" style={{ backgroundColor: cor }} />
                <CardContent className="historico-card__content">
                  {/* Topo */}
                  <div className="historico-card__top">
                    <div className="historico-card__avatar" style={{ backgroundColor: cor }}>
                      <SprayCan className="h-4 w-4 text-white" />
                    </div>
                    <div className="historico-card__info">
                      <p className="historico-card__nome">{cultura?.nome || "Cultura"}</p>
                      {irr.produtos && irr.produtos.length > 1 ? (
                        <p className="historico-card__produto">
                          Mistura ({irr.produtos.length}):{" "}
                          {irr.produtos
                            .map((item) =>
                              item.dosagem
                                ? `${item.nome_produto} (${item.dosagem})`
                                : item.nome_produto,
                            )
                            .join(" + ")}
                        </p>
                      ) : (
                        irr.produto && <p className="historico-card__produto">{irr.produto}</p>
                      )}
                    </div>
                    <span className={`historico-card__status ${irr.concluida ? "historico-card__status--done" : "historico-card__status--pending"}`}>
                      {irr.concluida ? "Concluída" : "Pendente"}
                    </span>
                  </div>

                  {/* Meta */}
                  <div className="historico-card__meta">
                    <span>{format(parseISO(irr.data), "dd 'de' MMMM 'de' yyyy", { locale: ptBR })} às {irr.horario.slice(0, 5)}</span>
                    {irr.dosagem && <span>· {irr.dosagem}</span>}
                    {irr.volume_calda && <span>· Calda: {irr.volume_calda}</span>}
                  </div>

                  {irr.observacao && <p className="historico-card__obs">{irr.observacao}</p>}

                  {/* Ações */}
                  <div className="historico-card__actions">
                    <button
                      className={`historico-card__toggle ${irr.concluida ? "historico-card__toggle--done" : ""}`}
                      onClick={() => handleToggle(irr)}
                    >
                      <Check className="h-3.5 w-3.5" />
                      {irr.concluida ? "Marcar como pendente" : "Marcar como concluída"}
                    </button>
                    <Button variant="ghost" size="icon" className="historico-card__delete" onClick={() => handleDelete(irr.id)}>
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
