import { useState, useEffect, useCallback } from "react";
import { Calendar } from "@/components/ui/calendar";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Plus, SprayCan, Check, Trash2, Bell } from "lucide-react";
import {
  getPulverizacoes, getCulturas, togglePulverizacao, deletePulverizacao,
  type Pulverizacao, type Cultura,
} from "@/lib/db";
import { NovaIrrigacaoDialog } from "@/components/NovaIrrigacaoDialog";
import {
  requestNotificationPermission, isNotificationSupported,
  getNotificationPermission, scheduleAllPendingNotifications, cancelNotification,
} from "@/lib/notifications";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { toast } from "sonner";

export default function CalendarioPage() {
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());
  const [dialogOpen, setDialogOpen] = useState(false);
  const [pulverizacoes, setPulverizacoes] = useState<Pulverizacao[]>([]);
  const [culturas, setCulturas] = useState<Cultura[]>([]);
  const [notifPermission, setNotifPermission] = useState<string>(getNotificationPermission());
  const [loading, setLoading] = useState(true);

  const loadData = useCallback(async () => {
    try {
      const [p, c] = await Promise.all([getPulverizacoes(), getCulturas()]);
      setPulverizacoes(p);
      setCulturas(c);
    } catch {
      toast.error("Erro ao carregar dados");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadData(); }, [loadData]);

  const dateStr = format(selectedDate, "yyyy-MM-dd");
  const doDia = pulverizacoes.filter(i => i.data === dateStr);

  const datesMap = new Map<string, { total: number; pendentes: number }>();
  pulverizacoes.forEach(i => {
    if (!datesMap.has(i.data)) datesMap.set(i.data, { total: 0, pendentes: 0 });
    const entry = datesMap.get(i.data)!;
    entry.total++;
    if (!i.concluida) entry.pendentes++;
  });

  const getCultura = useCallback((id: string) => culturas.find(c => c.id === id), [culturas]);
  const getCulturaNome = useCallback((id: string) => getCultura(id)?.nome ?? "Cultura", [getCultura]);

  useEffect(() => {
    if (notifPermission === "granted") {
      scheduleAllPendingNotifications(
        pulverizacoes.map(p => ({ ...p, culturaId: p.cultura_id })),
        getCulturaNome
      );
    }
  }, [pulverizacoes, notifPermission, getCulturaNome]);

  const handleRequestPermission = async () => {
    const granted = await requestNotificationPermission();
    setNotifPermission(granted ? "granted" : "denied");
  };

  const handleToggle = async (p: Pulverizacao) => {
    try {
      await togglePulverizacao(p.id, p.concluida);
      if (!p.concluida) cancelNotification(p.id);
      loadData();
    } catch { toast.error("Erro ao atualizar"); }
  };

  const handleDelete = async (id: string) => {
    try {
      cancelNotification(id);
      await deletePulverizacao(id);
      loadData();
    } catch { toast.error("Erro ao deletar"); }
  };

  if (loading) {
    return <div className="flex justify-center py-12"><div className="animate-spin h-8 w-8 border-4 border-primary border-t-transparent rounded-full" /></div>;
  }

  return (
    <div className="space-y-6">
      {isNotificationSupported() && notifPermission !== "granted" && notifPermission !== "denied" && (
        <Card className="border-info/30 bg-info/5">
          <CardContent className="p-3 flex items-center gap-3">
            <Bell className="h-5 w-5 text-info shrink-0" />
            <div className="flex-1">
              <p className="text-sm font-medium text-foreground">Ativar notificações?</p>
              <p className="text-xs text-muted-foreground">Receba lembretes antes da pulverização</p>
            </div>
            <Button size="sm" variant="outline" onClick={handleRequestPermission}>Ativar</Button>
          </CardContent>
        </Card>
      )}

      {notifPermission === "granted" && (
        <div className="flex items-center gap-2 text-xs text-success">
          <Bell className="h-3.5 w-3.5" />
          <span>Notificações ativadas</span>
        </div>
      )}

      <Card>
        <CardContent className="p-4">
          <Calendar
            mode="single"
            selected={selectedDate}
            onSelect={(d) => d && setSelectedDate(d)}
            locale={ptBR}
            className="w-full"
            modifiers={{
              hasPending: (date) => { const info = datesMap.get(format(date, "yyyy-MM-dd")); return !!info && info.pendentes > 0; },
              allDone: (date) => { const info = datesMap.get(format(date, "yyyy-MM-dd")); return !!info && info.pendentes === 0; },
            }}
            modifiersClassNames={{
              hasPending: "bg-warning/20 font-bold text-warning",
              allDone: "bg-success/20 font-bold text-success",
            }}
          />
          <div className="flex items-center gap-4 mt-3 text-xs text-muted-foreground justify-center">
            <span className="flex items-center gap-1"><span className="h-3 w-3 rounded bg-warning/30 inline-block" /> Pendente</span>
            <span className="flex items-center gap-1"><span className="h-3 w-3 rounded bg-success/30 inline-block" /> Concluída</span>
          </div>
        </CardContent>
      </Card>

      <div className="flex items-center justify-between">
        <h2 className="text-lg font-bold text-foreground">{format(selectedDate, "dd 'de' MMMM", { locale: ptBR })}</h2>
        <Button size="sm" onClick={() => setDialogOpen(true)} className="gap-1"><Plus className="h-4 w-4" />Agendar</Button>
      </div>

      {doDia.length === 0 ? (
        <Card><CardContent className="py-8 text-center"><SprayCan className="mx-auto h-10 w-10 text-muted-foreground/50 mb-2" /><p className="text-muted-foreground text-sm">Nenhuma pulverização agendada para este dia</p></CardContent></Card>
      ) : (
        <div className="space-y-3">
          {doDia.sort((a, b) => a.horario.localeCompare(b.horario)).map(irr => {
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
                      {irr.horario.slice(0, 5)}
                      {irr.dosagem && ` • ${irr.dosagem}`}
                      {irr.volume_calda && ` • Calda: ${irr.volume_calda}`}
                    </p>
                    {irr.observacao && <p className="text-xs text-muted-foreground">{irr.observacao}</p>}
                  </div>
                  {irr.concluida ? (
                    <Badge variant="secondary" className="bg-success/15 text-success text-xs">Concluída</Badge>
                  ) : (
                    <Badge variant="secondary" className="bg-warning/15 text-warning text-xs">Pendente</Badge>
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
      )}

      <NovaIrrigacaoDialog open={dialogOpen} onOpenChange={setDialogOpen} defaultDate={dateStr} onSaved={loadData} />
    </div>
  );
}
