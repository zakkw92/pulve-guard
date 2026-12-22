import { describe, it, expect, beforeEach, vi } from "vitest";
import {
	applyQueuedToggles,
	enqueuePulverizacaoToggle,
	flushOfflineQueue,
	getOfflineQueue,
	readOfflineCache,
	writeOfflineCache,
} from "@/lib/offlineSync";

describe("offlineSync", () => {
	beforeEach(() => {
		localStorage.clear();
	});

	it("salva e lê cache isolado por usuário", () => {
		writeOfflineCache("user-a", "culturas", [{ id: "c1", nome: "Soja" }]);
		writeOfflineCache("user-b", "culturas", [{ id: "c2", nome: "Milho" }]);

		expect(readOfflineCache("user-a", "culturas")).toEqual([
			{ id: "c1", nome: "Soja" },
		]);
		expect(readOfflineCache("user-b", "culturas")).toEqual([
			{ id: "c2", nome: "Milho" },
		]);
	});

	it("deduplica toggles offline para o mesmo registro e atualiza o cache local", () => {
		writeOfflineCache("user-a", "pulverizacoes", [
			{ id: "p1", concluida: false },
			{ id: "p2", concluida: false },
		]);

		enqueuePulverizacaoToggle("user-a", "p1", true);
		enqueuePulverizacaoToggle("user-a", "p1", false);
		enqueuePulverizacaoToggle("user-a", "p2", true);

		const queue = getOfflineQueue("user-a");
		expect(queue).toHaveLength(2);
		expect(queue.find((q) => q.pulverizacaoId === "p1")?.novoStatus).toBe(false);
		expect(queue.find((q) => q.pulverizacaoId === "p2")?.novoStatus).toBe(true);

		const cached = readOfflineCache<Array<{ id: string; concluida: boolean }>>(
			"user-a",
			"pulverizacoes",
		);
		expect(cached).toEqual([
			{ id: "p1", concluida: false },
			{ id: "p2", concluida: true },
		]);
	});

	it("aplica overlay de toggles pendentes sobre lista remota", () => {
		enqueuePulverizacaoToggle("user-a", "p1", true);
		const merged = applyQueuedToggles("user-a", [
			{ id: "p1", concluida: false },
			{ id: "p2", concluida: false },
		]);
		expect(merged[0].concluida).toBe(true);
		expect(merged[1].concluida).toBe(false);
	});

	it("sincroniza fila removendo apenas os itens confirmados", async () => {
		enqueuePulverizacaoToggle("user-a", "p1", true);
		enqueuePulverizacaoToggle("user-a", "p2", true);

		const remote = vi.fn(async (id: string) => {
			if (id === "p2") throw new Error("sem rede");
		});

		const res = await flushOfflineQueue("user-a", remote);
		expect(res).toEqual({ synced: 1, remaining: 1 });
		expect(getOfflineQueue("user-a").map((i) => i.pulverizacaoId)).toEqual(["p2"]);
	});
});
