// Browser notification utilities for scheduled spraying reminders

// ─── Permissão ────────────────────────────────────────────────────────────────
export async function requestNotificationPermission(): Promise<boolean> {
	if (!("Notification" in window)) return false;
	if (Notification.permission === "granted") return true;
	if (Notification.permission === "denied") return false;
	const result = await Notification.requestPermission();
	return result === "granted";
}

export function isNotificationSupported(): boolean {
	return "Notification" in window;
}

export function getNotificationPermission():
	| NotificationPermission
	| "unsupported" {
	if (!("Notification" in window)) return "unsupported";
	return Notification.permission;
}

// ─── Service Worker ───────────────────────────────────────────────────────────
let swRegistration: ServiceWorkerRegistration | null = null;
let swReady = false;

export async function initNotifications(): Promise<void> {
	if (!("serviceWorker" in navigator)) return;
	try {
		swRegistration = await navigator.serviceWorker.register(
			"/sw-notifications.js",
			{ scope: "/" },
		);
		await navigator.serviceWorker.ready;
		swReady = true;
		console.log("[notifications] SW registrado com sucesso");
	} catch (err) {
		console.warn(
			"[notifications] Falha ao registrar SW, usando fallback:",
			err,
		);
	}
}

function sendToSW(message: object): boolean {
	const sw =
		swRegistration?.active ??
		swRegistration?.waiting ??
		swRegistration?.installing;
	if (sw) {
		sw.postMessage(message);
		return true;
	}
	return false;
}

// ─── Fallback com setTimeout ──────────────────────────────────────────────────
const activeTimers = new Map<string, number>();

// Browser setTimeout overflows signed 32-bit int (~24.8 days) and fires immediately
const MAX_TIMEOUT_MS = 2_147_483_647;

function scheduleViaTimeout(
	key: string,
	title: string,
	body: string,
	fireAt: number,
): void {
	const delay = fireAt - Date.now();
	if (!Number.isFinite(delay) || delay <= 0 || delay > MAX_TIMEOUT_MS) return;

	if (activeTimers.has(key)) clearTimeout(activeTimers.get(key)!);

	const id = window.setTimeout(() => {
		if (Notification.permission === "granted") {
			new Notification(title, {
				body,
				icon: "/placeholder.svg",
				tag: key,
			});
		}
		activeTimers.delete(key);
	}, delay);

	activeTimers.set(key, id);
}

function cancelViaTimeout(irrigacaoId: string): void {
	for (const suffix of ["-reminder", "-exact"]) {
		const key = `${irrigacaoId}${suffix}`;
		if (activeTimers.has(key)) {
			clearTimeout(activeTimers.get(key)!);
			activeTimers.delete(key);
		}
	}
}

// ─── API pública ──────────────────────────────────────────────────────────────
export function parseScheduledTimestamp(data: string, horario: string): number {
	const hhmm = horario.trim().slice(0, 5);
	return new Date(`${data}T${hhmm}:00`).getTime();
}

export function scheduleIrrigacaoNotification(
	irrigacaoId: string,
	culturaNome: string,
	data: string, // YYYY-MM-DD
	horario: string, // HH:mm or HH:mm:ss
	produto: string,
): void {
	const scheduledDate = parseScheduledTimestamp(data, horario);
	if (!Number.isFinite(scheduledDate)) return;
	const reminderDate = scheduledDate - 30 * 60 * 1000;
	const horarioCurto = horario.trim().slice(0, 5);

	if (
		swReady &&
		sendToSW({
			type: "SCHEDULE",
			payload: { id: irrigacaoId, culturaNome, data, horario, produto },
		})
	) {
		return;
	}

	// fallback local
	cancelViaTimeout(irrigacaoId);

	scheduleViaTimeout(
		`${irrigacaoId}-reminder`,
		"🔔 Pulverização em 30 minutos",
		`${culturaNome} — ${produto || "Sem produto"} às ${horarioCurto}`,
		reminderDate,
	);

	scheduleViaTimeout(
		`${irrigacaoId}-exact`,
		"⏰ Hora de pulverizar!",
		`${culturaNome} — ${produto || "Sem produto"}`,
		scheduledDate,
	);
}

export function cancelNotification(irrigacaoId: string): void {
	if (
		!(swReady && sendToSW({ type: "CANCEL", payload: { id: irrigacaoId } }))
	) {
		cancelViaTimeout(irrigacaoId);
	}
}

export function scheduleAllPendingNotifications(
	irrigacoes: {
		id: string;
		data: string;
		horario: string;
		produto: string;
		culturaId: string;
		concluida: boolean;
	}[],
	getCulturaNome: (id: string) => string,
): void {
	irrigacoes
		.filter((i) => !i.concluida)
		.forEach((i) => {
			scheduleIrrigacaoNotification(
				i.id,
				getCulturaNome(i.culturaId),
				i.data,
				i.horario,
				i.produto,
			);
		});
}
