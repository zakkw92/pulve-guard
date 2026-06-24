import { useState, useEffect, useCallback, useRef } from "react";
import { Calendar } from "@/components/ui/calendar";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Plus, SprayCan, Check, Trash2 } from "lucide-react";
import { BellIcon, type BellIconHandle } from "@animateicons/react/lucide";

import {
	getPulverizacoes,
	getCulturas,
	togglePulverizacao,
	deletePulverizacao,
	type Pulverizacao,
	type Cultura,
} from "@/lib/db";
import { NovaIrrigacaoDialog } from "@/components/NovaIrrigacaoDialog";
import {
	requestNotificationPermission,
	isNotificationSupported,
	getNotificationPermission,
	scheduleAllPendingNotifications,
	cancelNotification,
} from "@/lib/notifications";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { toast } from "sonner";
import "../styles/pages.css";
import "../styles/CalendarioPage.css";

export default function CalendarioPage() {
	const [selectedDate, setSelectedDate] = useState<Date>(new Date());
	const [dialogOpen, setDialogOpen] = useState(false);
	const [pulverizacoes, setPulverizacoes] = useState<Pulverizacao[]>([]);
	const [culturas, setCulturas] = useState<Cultura[]>([]);
	const [notifPermission, setNotifPermission] = useState<string>(
		getNotificationPermission(),
	);
	const [loading, setLoading] = useState(true);
	const bellRef = useRef<BellIconHandle>(null);
	const bellGrantedRef = useRef<BellIconHandle>(null);

	useEffect(() => {
		const interval = setInterval(() => {
			bellRef.current?.startAnimation();
			bellGrantedRef.current?.startAnimation();
		}, 2000);
		return () => clearInterval(interval);
	}, []);

	const loadData = useCallback(async () => {
		try {
			const [p, c] = await Promise.all([
				getPulverizacoes(),
				getCulturas(),
			]);
			setPulverizacoes(p);
			setCulturas(c);
		} catch {
			toast.error("Erro ao carregar dados");
		} finally {
			setLoading(false);
		}
	}, []);

	useEffect(() => {
		loadData();
	}, [loadData]);

	const dateStr = format(selectedDate, "yyyy-MM-dd");
	const doDia = pulverizacoes.filter((i) => i.data === dateStr);

	const datesMap = new Map<string, { total: number; pendentes: number }>();
	pulverizacoes.forEach((i) => {
		if (!datesMap.has(i.data))
			datesMap.set(i.data, { total: 0, pendentes: 0 });
		const entry = datesMap.get(i.data)!;
		entry.total++;
		if (!i.concluida) entry.pendentes++;
	});

	const getCultura = useCallback(
		(id: string) => culturas.find((c) => c.id === id),
		[culturas],
	);
	const getCulturaNome = useCallback(
		(id: string) => getCultura(id)?.nome ?? "Cultura",
		[getCultura],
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
			await togglePulverizacao(p.id, p.concluida);
			if (!p.concluida) cancelNotification(p.id);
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
		<div className="space-y-6">
			{isNotificationSupported() &&
				notifPermission !== "granted" &&
				notifPermission !== "denied" && (
					<Card className="border-info/30 bg-info/5">
						<CardContent className="notif-banner__content">
							<BellIcon ref={bellRef} size={32} duration={1} color="#ffffff" />
							<div className="notif-banner__body">
								<p className="notif-banner__title">
									Ativar notificações?
								</p>
								<p className="notif-banner__sub">
									Receba lembretes antes da pulverização
								</p>
							</div>
							<Button
								size="sm"
								variant="outline"
								onClick={handleRequestPermission}
							>
								Ativar
							</Button>
						</CardContent>
					</Card>
				)}

			{notifPermission === "granted" && (
				<div className="notif-granted">
					<BellIcon ref={bellGrantedRef} size={32} duration={1} color="#ffffff" />
					<span className="text-3xl font-bold text-white">
						Notificações ativadas
					</span>
				</div>
			)}

			<div className="calendario-layout">
				<div className="calendario-layout__calendar">
					<Card>
						<CardContent className="p-4">
							<Calendar
								mode="single"
								selected={selectedDate}
								onSelect={(d) => d && setSelectedDate(d)}
								locale={ptBR}
								className="w-full"
								modifiers={{
									hasPending: (date) => {
										const info = datesMap.get(
											format(date, "yyyy-MM-dd"),
										);
										return !!info && info.pendentes > 0;
									},
									allDone: (date) => {
										const info = datesMap.get(
											format(date, "yyyy-MM-dd"),
										);
										return !!info && info.pendentes === 0;
									},
								}}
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

				<div className="calendario-layout__list">
					<div className="page-header">
						<h2 className="page-header__title">
							{format(selectedDate, "dd 'de' MMMM", {
								locale: ptBR,
							})}
						</h2>
						<Button
							size="sm"
							onClick={() => setDialogOpen(true)}
							className="gap-1"
						>
							<Plus className="h-4 w-4" />
							Agendar
						</Button>
					</div>

					{doDia.length === 0 ? (
						<Card>
							<CardContent className="empty-card__content">
								<SprayCan className="empty-card__icon" />
								<p className="empty-card__text">
									Nenhuma pulverização agendada para este dia
								</p>
							</CardContent>
						</Card>
					) : (
						<div className="list-space">
							{doDia
								.sort((a, b) =>
									a.horario.localeCompare(b.horario),
								)
								.map((irr) => {
									const cultura = getCultura(irr.cultura_id);
									return (
										<Card
											key={irr.id}
											className={
												irr.concluida
													? "item-card--done"
													: ""
											}
										>
											<CardContent className="item-card__content">
												<div
													className="item-card__avatar"
													style={{
														backgroundColor:
															cultura?.cor ||
															"hsl(var(--primary))",
													}}
												>
													<SprayCan className="item-card__avatar-icon" />
												</div>
												<div className="item-card__body">
													<div className="item-card__body-row">
														<p className="item-card__name">
															{cultura?.nome ||
																"Cultura"}
														</p>
														{irr.produto && (
															<span className="item-card__tag">
																{irr.produto}
															</span>
														)}
													</div>
													<p className="item-card__meta">
														{irr.horario.slice(
															0,
															5,
														)}
														{irr.dosagem &&
															` • ${irr.dosagem}`}
														{irr.volume_calda &&
															` • Calda: ${irr.volume_calda}`}
													</p>
													{irr.observacao && (
														<p className="item-card__obs">
															{irr.observacao}
														</p>
													)}
												</div>
												{irr.concluida ? (
													<Badge
														variant="secondary"
														className="badge-success"
													>
														Concluída
													</Badge>
												) : (
													<Badge
														variant="secondary"
														className="badge-warning"
													>
														Pendente
													</Badge>
												)}
												<Button
													variant="ghost"
													size="icon"
													onClick={() =>
														handleToggle(irr)
													}
												>
													<Check
														className={
															irr.concluida
																? "check-icon--done"
																: "check-icon--pending"
														}
													/>
												</Button>
												<Button
													variant="ghost"
													size="icon"
													onClick={() =>
														handleDelete(irr.id)
													}
												>
													<Trash2 className="trash-icon" />
												</Button>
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
				onOpenChange={setDialogOpen}
				defaultDate={dateStr}
				onSaved={loadData}
			/>
		</div>
	);
}
