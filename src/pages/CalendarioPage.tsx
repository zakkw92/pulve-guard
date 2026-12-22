import { useState, useEffect, useCallback, useRef, useMemo } from "react";
import { Calendar } from "@/components/ui/calendar";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Plus, SprayCan, Check, Trash2, Bell, Calculator } from "lucide-react";

import {
    getPulverizacoes,
    getCulturas,
    getProdutos,
    togglePulverizacao,
    deletePulverizacao,
    type Pulverizacao,
    type Cultura,
    type ProdutoEstoque,
} from "@/lib/db";
import { NovaIrrigacaoDialog } from "@/components/NovaIrrigacaoDialog";
import { WeatherDialog } from "@/components/WeatherDialog";
import {
    CalendarioIaBar,
    type AgendamentoPrefill,
} from "@/components/CalendarioIaBar";
import { useWeather } from "@/hooks/useWeather";
import { avaliarJanelaPulverizacao } from "@/lib/janelaPulverizacao";
import {
    requestNotificationPermission,
    isNotificationSupported,
    getNotificationPermission,
    scheduleAllPendingNotifications,
    cancelNotification,
} from "@/lib/notifications";
import { OFFLINE_SYNCED_EVENT } from "@/lib/offlineSync";
import { format, parseISO } from "date-fns";
import { ptBR } from "date-fns/locale";
import { toast } from "sonner";
import "../styles/pages.css";
import "../styles/CalendarioPage.css";

export default function CalendarioPage() {
    const [selectedDate, setSelectedDate] = useState<Date>(new Date());
    const [dialogOpen, setDialogOpen] = useState(false);
    const [dialogInitialView, setDialogInitialView] = useState<"form" | "calculadora">("form");
    const [aiPrefill, setAiPrefill] = useState<AgendamentoPrefill | null>(null);
    const [pulverizacoes, setPulverizacoes] = useState<Pulverizacao[]>([]);
    const [culturas, setCulturas] = useState<Cultura[]>([]);
    const [produtos, setProdutos] = useState<ProdutoEstoque[]>([]);
    const [notifPermission, setNotifPermission] = useState<string>(
        getNotificationPermission(),
    );
    const [loading, setLoading] = useState(true);
    const { climaAtual } = useWeather("Passo Fundo");

    const climaResumo = useMemo(() => {
        if (!climaAtual) return null;
        const ventoKmh = (climaAtual.wind?.speed ?? 0) * 3.6;
        return {
            cidade: climaAtual.name,
            tempC: climaAtual.main.temp,
            umidade: climaAtual.main.humidity,
            ventoKmh,
            avaliacao: avaliarJanelaPulverizacao({
                tempC: climaAtual.main.temp,
                umidade: climaAtual.main.humidity,
                ventoKmh,
                weatherMain: climaAtual.weather?.[0]?.main,
                chuvaMm: climaAtual.rain?.["1h"] ?? climaAtual.rain?.["3h"],
            }),
        };
    }, [climaAtual]);

    const loadData = useCallback(async () => {
        try {
            const [p, c, prod] = await Promise.all([
                getPulverizacoes(),
                getCulturas(),
                getProdutos().catch(() => [] as ProdutoEstoque[]),
            ]);
            setPulverizacoes(p);
            setCulturas(c);
            setProdutos(prod);
        } catch {
            toast.error("Erro ao carregar dados");
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        loadData();
        window.addEventListener(OFFLINE_SYNCED_EVENT, loadData);
        return () => window.removeEventListener(OFFLINE_SYNCED_EVENT, loadData);
    }, [loadData]);

    const dateStr = useMemo(
        () => format(selectedDate, "yyyy-MM-dd"),
        [selectedDate],
    );

    const doDia = useMemo(() => {
        return pulverizacoes
            .filter((i) => i.data === dateStr)
            .sort((a, b) => a.horario.localeCompare(b.horario));
    }, [pulverizacoes, dateStr]);

    const pendentesDoDia = useMemo(() => {
        return doDia.filter((i) => !i.concluida).length;
    }, [doDia]);

    const culturasMap = useMemo(() => {
        const map = new Map<string, Cultura>();
        culturas.forEach((c) => map.set(c.id, c));
        return map;
    }, [culturas]);

    const datesMap = useMemo(() => {
        const map = new Map<string, { total: number; pendentes: number }>();
        pulverizacoes.forEach((i) => {
            if (!map.has(i.data)) map.set(i.data, { total: 0, pendentes: 0 });
            const entry = map.get(i.data)!;
            entry.total++;
            if (!i.concluida) entry.pendentes++;
        });
        return map;
    }, [pulverizacoes]);

    const calendarModifiers = useMemo(
        () => ({
            hasPending: (date: Date) => {
                const info = datesMap.get(format(date, "yyyy-MM-dd"));
                return !!info && info.pendentes > 0;
            },
            allDone: (date: Date) => {
                const info = datesMap.get(format(date, "yyyy-MM-dd"));
                return !!info && info.pendentes === 0;
            },
        }),
        [datesMap],
    );

    const getCulturaNome = useCallback(
        (id: string) => culturasMap.get(id)?.nome ?? "Cultura",
        [culturasMap],
    );

    useEffect(() => {
        if (notifPermission === "granted") {
            scheduleAllPendingNotifications(
                pulverizacoes.map((p) => ({ ...p, culturaId: p.cultura_id })),
                getCulturaNome,
            );
        }
    }, [pulverizacoes, notifPermission, getCulturaNome]);

    const handleRequestPermission = async () => {
        const granted = await requestNotificationPermission();
        setNotifPermission(granted ? "granted" : "denied");
    };

    const handleToggle = async (p: Pulverizacao) => {
        try {
            const { offlineQueued } = await togglePulverizacao(p.id, p.concluida);
            if (!p.concluida) cancelNotification(p.id);
            if (offlineQueued) {
                toast.info("Salvo no aparelho — sincroniza quando voltar o sinal.");
            }
            loadData();
        } catch {
            toast.error("Erro ao atualizar");
        }
    };

    const handleDelete = async (id: string) => {
        try {
            cancelNotification(id);
            await deletePulverizacao(id);
            loadData();
        } catch {
            toast.error("Erro ao deletar");
        }
    };

    if (loading) {
        return (
            <div className="page-loading">
                <div className="page-loading__spinner" />
            </div>
        );
    }

    return (
        <div className="space-y-4">
            {/* Banner notificação */}
            {isNotificationSupported() &&
                notifPermission !== "granted" &&
                notifPermission !== "denied" && (
                    <div className="notif-banner">
                        <Bell className="h-5 w-5 text-white animate-pulse shrink-0" />
                        <div className="notif-banner__body">
                            <p className="notif-banner__title">
                                Ativar notificações
                            </p>
                            <p className="notif-banner__sub">
                                Receba lembretes antes da pulverização
                            </p>
                        </div>
                        <Button
                            size="sm"
                            className="notif-banner__btn"
                            onClick={handleRequestPermission}
                        >
                            Ativar
                        </Button>
                    </div>
                )}

            {notifPermission === "granted" && (
                <div className="notif-granted">
                    <Bell className="h-[18px] w-[18px] shrink-0" aria-hidden="true" />
                    <span>Notificações ativas</span>
                </div>
            )}

            <CalendarioIaBar
                culturas={culturas}
                produtos={produtos}
                dataReferencia={format(new Date(), "yyyy-MM-dd")}
                climaResumo={climaResumo}
                onExtracted={(prefill) => {
                    if (prefill.data) {
                        const parsed = parseISO(prefill.data);
                        if (!Number.isNaN(parsed.getTime())) {
                            setSelectedDate(parsed);
                        }
                    }
                    setAiPrefill(prefill);
                    setDialogInitialView("form");
                    setDialogOpen(true);
                }}
            />

            <div className="calendario-layout">
                {/* Calendário */}
                <div className="calendario-layout__calendar">
                    <Card className="rounded-2xl">
                        <CardContent className="p-4">
                            <Calendar
                                mode="single"
                                selected={selectedDate}
                                onSelect={(d) => d && setSelectedDate(d)}
                                locale={ptBR}
                                className="w-full"
                                modifiers={calendarModifiers}
                                modifiersClassNames={{
                                    hasPending:
                                        "bg-warning/20 font-bold text-warning",
                                    allDone:
                                        "bg-success/20 font-bold text-success",
                                }}
                            />
                            <div className="calendar-legend">
                                <span className="calendar-legend__item">
                                    <span className="calendar-legend__dot--warning" />{" "}
                                    Pendente
                                </span>
                                <span className="calendar-legend__item">
                                    <span className="calendar-legend__dot--success" />{" "}
                                    Concluída
                                </span>
                            </div>
                        </CardContent>
                    </Card>
                </div>

                {/* Lista do dia */}
                <div className="calendario-layout__list">
                    {/* Header do dia */}
                    <div className="dia-header flex flex-wrap items-center justify-between gap-2">
                        <div>
                            <h2 className="dia-header__date">
                                {format(selectedDate, "dd 'de' MMMM", {
                                    locale: ptBR,
                                })}
                            </h2>
                            <p className="dia-header__sub">
                                {doDia.length === 0
                                    ? "Nenhuma pulverização"
                                    : `${doDia.length} pulverização${doDia.length !== 1 ? "s" : ""}`}
                                {pendentesDoDia > 0 && (
                                    <span className="dia-header__badge">
                                        {pendentesDoDia} pendente
                                        {pendentesDoDia !== 1 ? "s" : ""}
                                    </span>
                                )}
                            </p>
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                            <WeatherDialog />
                            <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={() => {
                                    setDialogInitialView("calculadora");
                                    setDialogOpen(true);
                                }}
                                className="gap-1.5"
                            >
                                <Calculator className="h-4 w-4" aria-hidden="true" />
                                Calculadora / Ficha
                            </Button>
                            <Button
                                size="sm"
                                onClick={() => {
                                    setDialogInitialView("form");
                                    setDialogOpen(true);
                                }}
                                className="dia-header__btn"
                            >
                                <Plus className="h-4 w-4" aria-hidden="true" />
                                Agendar
                            </Button>
                        </div>
                    </div>

                    {/* Cards */}
                    {doDia.length === 0 ? (
                        <Card className="rounded-2xl">
                            <CardContent className="cal-empty">
                                <div className="cal-empty__icon-wrap">
                                    <SprayCan className="cal-empty__icon" />
                                </div>
                                <p className="cal-empty__title">
                                    Nenhuma pulverização
                                </p>
                                <p className="cal-empty__sub">
                                    Nenhuma pulverização agendada para este dia.
                                </p>
                                <Button
                                    size="sm"
                                    onClick={() => setDialogOpen(true)}
                                    className="gap-2 mt-1"
                                >
                                    <Plus className="h-4 w-4" />
                                    Agendar
                                </Button>
                            </CardContent>
                        </Card>
                    ) : (
                        <div className="space-y-3 p-3">
                            {doDia.map((irr) => {
                                const cultura = culturasMap.get(irr.cultura_id);
                                const cor =
                                    cultura?.cor || "hsl(var(--primary))";
                                return (
                                    <Card
                                        key={irr.id}
                                        className={`cal-card ${irr.concluida ? "cal-card--done" : ""}`}
                                    >
                                        <div
                                            className="cal-card__border"
                                            style={{ backgroundColor: cor }}
                                        />
                                        <CardContent className="cal-card__content">
                                            <div className="cal-card__top">
                                                <div
                                                    className="cal-card__avatar"
                                                    style={{
                                                        backgroundColor: cor,
                                                    }}
                                                >
                                                    <SprayCan className="h-4 w-4 text-white" />
                                                </div>
                                                <div className="cal-card__info">
                                                    <p className="cal-card__nome">
                                                        {cultura?.nome ||
                                                            "Cultura"}
                                                    </p>
                                                    {irr.produtos && irr.produtos.length > 1 ? (
                                                        <p className="cal-card__produto">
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
                                                        irr.produto && (
                                                            <p className="cal-card__produto">
                                                                {irr.produto}
                                                            </p>
                                                        )
                                                    )}
                                                </div>
                                                <span className="cal-card__horario">
                                                    {irr.horario.slice(0, 5)}
                                                </span>
                                            </div>

                                            {(irr.dosagem ||
                                                irr.volume_calda) && (
                                                <div className="cal-card__meta">
                                                    {irr.dosagem && (
                                                        <span>
                                                            {irr.dosagem}
                                                        </span>
                                                    )}
                                                    {irr.volume_calda && (
                                                        <span>
                                                            Calda:{" "}
                                                            {irr.volume_calda}
                                                        </span>
                                                    )}
                                                </div>
                                            )}

                                            {irr.observacao && (
                                                <p className="cal-card__obs">
                                                    {irr.observacao}
                                                </p>
                                            )}

                                            <div className="cal-card__actions">
                                                <button
                                                    className={`cal-card__toggle ${irr.concluida ? "cal-card__toggle--done" : ""}`}
                                                    onClick={() =>
                                                        handleToggle(irr)
                                                    }
                                                >
                                                    <Check className="h-3.5 w-3.5" />
                                                    {irr.concluida
                                                        ? "Marcar como pendente"
                                                        : "Marcar como concluída"}
                                                </button>
                                                <span
                                                    className={`cal-card__status ${irr.concluida ? "cal-card__status--done" : "cal-card__status--pending"}`}
                                                >
                                                    {irr.concluida
                                                        ? "Concluída"
                                                        : "Pendente"}
                                                </span>
                                                <Button
                                                    variant="ghost"
                                                    size="icon"
                                                    className="cal-card__delete"
                                                    onClick={() =>
                                                        handleDelete(irr.id)
                                                    }
                                                >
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
            </div>

            <NovaIrrigacaoDialog
                open={dialogOpen}
                onOpenChange={(open) => {
                    setDialogOpen(open);
                    if (!open) {
                        setAiPrefill(null);
                        setDialogInitialView("form");
                    }
                }}
                defaultDate={dateStr}
                initialView={dialogInitialView}
                onSaved={loadData}
                prefill={aiPrefill}
                climaAlerta={
                    climaResumo
                        ? {
                              avaliacao: climaResumo.avaliacao,
                              ventoKmh: climaResumo.ventoKmh,
                              tempC: climaResumo.tempC,
                          }
                        : null
                }
            />
        </div>
    );
}