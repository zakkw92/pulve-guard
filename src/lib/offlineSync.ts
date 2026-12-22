const CACHE_PREFIX = "pulveguard_offline_cache_v1:";
const QUEUE_KEY = "pulveguard_offline_queue_v1";

export const OFFLINE_CHANGE_EVENT = "pulveguard:offline-change";
export const OFFLINE_SYNCED_EVENT = "pulveguard:offline-synced";

export type OfflineCacheBucket =
	| "pulverizacoes"
	| "culturas"
	| "produtos"
	| "areas";

export interface QueuedToggleMutation {
	type: "toggle_pulverizacao";
	userId: string;
	pulverizacaoId: string;
	novoStatus: boolean;
	queuedAt: number;
}

function emitEvent(name: string) {
	if (typeof window !== "undefined") {
		window.dispatchEvent(new CustomEvent(name));
	}
}

export function isOfflineNetworkError(error: unknown): boolean {
	if (typeof navigator !== "undefined" && navigator.onLine === false) {
		return true;
	}
	if (error instanceof TypeError) return true;
	const msg =
		typeof error === "object" && error !== null && "message" in error
			? String((error as { message: unknown }).message).toLowerCase()
			: "";
	return (
		msg.includes("failed to fetch") ||
		msg.includes("networkerror") ||
		msg.includes("load failed") ||
		msg.includes("network request failed")
	);
}

export function writeOfflineCache<T>(
	userId: string,
	bucket: OfflineCacheBucket,
	data: T,
): void {
	try {
		localStorage.setItem(
			`${CACHE_PREFIX}${userId}:${bucket}`,
			JSON.stringify({ data, cachedAt: Date.now() }),
		);
	} catch {
		// Ignora erro de quota ou modo privado
	}
}

export function readOfflineCache<T>(
	userId: string,
	bucket: OfflineCacheBucket,
): T | null {
	try {
		const raw = localStorage.getItem(`${CACHE_PREFIX}${userId}:${bucket}`);
		if (!raw) return null;
		const parsed = JSON.parse(raw) as { data?: T };
		return parsed?.data ?? null;
	} catch {
		return null;
	}
}

export function getOfflineQueue(userId?: string): QueuedToggleMutation[] {
	try {
		const raw = localStorage.getItem(QUEUE_KEY);
		if (!raw) return [];
		const parsed = JSON.parse(raw) as QueuedToggleMutation[];
		if (!Array.isArray(parsed)) return [];
		return userId ? parsed.filter((item) => item.userId === userId) : parsed;
	} catch {
		return [];
	}
}

function saveOfflineQueue(items: QueuedToggleMutation[]): void {
	try {
		localStorage.setItem(QUEUE_KEY, JSON.stringify(items));
	} catch {
		// Ignora erro de quota
	}
	emitEvent(OFFLINE_CHANGE_EVENT);
}

export function enqueuePulverizacaoToggle(
	userId: string,
	pulverizacaoId: string,
	novoStatus: boolean,
): void {
	const current = getOfflineQueue().filter(
		(item) =>
			!(
				item.userId === userId &&
				item.pulverizacaoId === pulverizacaoId &&
				item.type === "toggle_pulverizacao"
			),
	);
	current.push({
		type: "toggle_pulverizacao",
		userId,
		pulverizacaoId,
		novoStatus,
		queuedAt: Date.now(),
	});
	saveOfflineQueue(current);

	const cached = readOfflineCache<Array<{ id: string; concluida: boolean }>>(
		userId,
		"pulverizacoes",
	);
	if (cached) {
		const updated = cached.map((p) =>
			p.id === pulverizacaoId ? { ...p, concluida: novoStatus } : p,
		);
		writeOfflineCache(userId, "pulverizacoes", updated);
	}
}

export function applyQueuedToggles<T extends { id: string; concluida: boolean }>(
	userId: string,
	items: T[],
): T[] {
	const queue = getOfflineQueue(userId);
	if (queue.length === 0) return items;
	const pendingById = new Map(
		queue.map((q) => [q.pulverizacaoId, q.novoStatus]),
	);
	return items.map((item) =>
		pendingById.has(item.id)
			? { ...item, concluida: pendingById.get(item.id)! }
			: item,
	);
}

export async function flushOfflineQueue(
	userId: string,
	applyRemoteToggle: (id: string, novoStatus: boolean) => Promise<void>,
): Promise<{ synced: number; remaining: number }> {
	const allItems = getOfflineQueue();
	const mine = allItems.filter((item) => item.userId === userId);
	if (mine.length === 0) {
		return { synced: 0, remaining: 0 };
	}

	const others = allItems.filter((item) => item.userId !== userId);
	const stillPending: QueuedToggleMutation[] = [];
	let synced = 0;

	for (const item of mine) {
		try {
			await applyRemoteToggle(item.pulverizacaoId, item.novoStatus);
			synced++;
		} catch {
			stillPending.push(item);
		}
	}

	saveOfflineQueue([...others, ...stillPending]);
	if (synced > 0) {
		emitEvent(OFFLINE_SYNCED_EVENT);
	}
	return { synced, remaining: stillPending.length };
}
