import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import {
	parseScheduledTimestamp,
	scheduleIrrigacaoNotification,
	cancelNotification,
} from "../lib/notifications";

describe("notifications", () => {
	beforeEach(() => {
		vi.useFakeTimers();
		vi.setSystemTime(new Date("2026-12-22T10:00:00"));
	});

	afterEach(() => {
		vi.useRealTimers();
	});

	it("aceita horários HH:mm e HH:mm:ss vindos do Postgres sem gerar NaN", () => {
		const tsCurto = parseScheduledTimestamp("2026-12-22", "14:30");
		const tsPostgres = parseScheduledTimestamp("2026-12-22", "14:30:00");
		expect(Number.isFinite(tsCurto)).toBe(true);
		expect(tsPostgres).toBe(tsCurto);
	});

	it("não dispara imediatamente para agendamentos acima de 25 dias (overflow 32-bit)", () => {
		const spy = vi.fn();
		vi.stubGlobal("Notification", Object.assign(spy, { permission: "granted" }));

		scheduleIrrigacaoNotification("p-far", "Soja", "2027-03-01", "08:00:00", "Heat");
		vi.advanceTimersByTime(10_000);
		expect(spy).not.toHaveBeenCalled();

		cancelNotification("p-far");
		vi.unstubAllGlobals();
	});

	it("agenda lembrete 30min antes e cancela quando solicitado", () => {
		const spy = vi.fn();
		vi.stubGlobal("Notification", Object.assign(spy, { permission: "granted" }));

		scheduleIrrigacaoNotification("p-1", "Soja", "2026-12-22", "11:00:00", "Opera");
		cancelNotification("p-1");
		vi.advanceTimersByTime(60 * 60 * 1000);
		expect(spy).not.toHaveBeenCalled();

		vi.unstubAllGlobals();
	});
});
