// Browser notification utilities for scheduled spraying reminders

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

export function getNotificationPermission(): NotificationPermission | "unsupported" {
  if (!("Notification" in window)) return "unsupported";
  return Notification.permission;
}

export function scheduleNotification(title: string, body: string, scheduledTime: Date): number | null {
  const now = Date.now();
  const delay = scheduledTime.getTime() - now;
  if (delay <= 0) return null; // Already passed
  
  const timeoutId = window.setTimeout(() => {
    if (Notification.permission === "granted") {
      new Notification(title, {
        body,
        icon: "/placeholder.svg",
        tag: `pulverizacao-${scheduledTime.getTime()}`,
      });
    }
  }, delay);

  return timeoutId;
}

// Store active timeout IDs to allow cancellation
const activeTimers = new Map<string, number>();

export function scheduleIrrigacaoNotification(
  irrigacaoId: string,
  culturaNome: string,
  data: string, // YYYY-MM-DD
  horario: string, // HH:mm
  produto: string
): void {
  // Cancel existing timer for this irrigation
  cancelNotification(irrigacaoId);

  const [hours, minutes] = horario.split(":").map(Number);
  const scheduledDate = new Date(`${data}T${horario}:00`);

  // Schedule 30 min before
  const reminderDate = new Date(scheduledDate.getTime() - 30 * 60 * 1000);
  
  if (reminderDate.getTime() > Date.now()) {
    const timerId = scheduleNotification(
      "🔔 Pulverização em 30 minutos",
      `${culturaNome} — ${produto || "Sem produto"} às ${horario}`,
      reminderDate
    );
    if (timerId !== null) {
      activeTimers.set(`${irrigacaoId}-reminder`, timerId);
    }
  }

  // Schedule at exact time
  if (scheduledDate.getTime() > Date.now()) {
    const timerId = scheduleNotification(
      "⏰ Hora de pulverizar!",
      `${culturaNome} — ${produto || "Sem produto"}`,
      scheduledDate
    );
    if (timerId !== null) {
      activeTimers.set(`${irrigacaoId}-exact`, timerId);
    }
  }
}

export function cancelNotification(irrigacaoId: string): void {
  const reminderKey = `${irrigacaoId}-reminder`;
  const exactKey = `${irrigacaoId}-exact`;
  
  if (activeTimers.has(reminderKey)) {
    clearTimeout(activeTimers.get(reminderKey)!);
    activeTimers.delete(reminderKey);
  }
  if (activeTimers.has(exactKey)) {
    clearTimeout(activeTimers.get(exactKey)!);
    activeTimers.delete(exactKey);
  }
}

export function scheduleAllPendingNotifications(
  irrigacoes: { id: string; data: string; horario: string; produto: string; culturaId: string; concluida: boolean }[],
  getCulturaNome: (id: string) => string
): void {
  irrigacoes
    .filter(i => !i.concluida)
    .forEach(i => {
      scheduleIrrigacaoNotification(i.id, getCulturaNome(i.culturaId), i.data, i.horario, i.produto);
    });
}
