import { useEffect, useState, useCallback } from "react";
import { RefreshCw, WifiOff, CloudUpload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/use-auth.hook";
import {
	getOfflineQueue,
	OFFLINE_CHANGE_EVENT,
	OFFLINE_SYNCED_EVENT,
} from "@/lib/offlineSync";
import { sincronizarFilaOffline } from "@/lib/db";
import { toast } from "sonner";

export function OfflineStatusBar() {
	const { user } = useAuth();
	const [isOnline, setIsOnline] = useState<boolean>(() =>
		typeof navigator === "undefined" ? true : navigator.onLine,
	);
	const [pendingCount, setPendingCount] = useState<number>(() =>
		user?.id ? getOfflineQueue(user.id).length : 0,
	);
	const [syncing, setSyncing] = useState(false);

	const refreshCount = useCallback(() => {
		setPendingCount(user?.id ? getOfflineQueue(user.id).length : 0);
	}, [user?.id]);

	const handleSync = useCallback(
		async (silent = false) => {
			if (!user?.id || syncing) return;
			if (typeof navigator !== "undefined" && !navigator.onLine) return;
			const currentPending = getOfflineQueue(user.id).length;
			if (currentPending === 0) return;

			setSyncing(true);
			try {
				const { synced, remaining } = await sincronizarFilaOffline();
				refreshCount();
				if (synced > 0) {
					toast.success(
						`${synced} ${synced === 1 ? "alteração sincronizada" : "alterações sincronizadas"} com o servidor.`,
					);
				} else if (!silent && remaining > 0) {
					toast.warning("Ainda sem conexão estável para sincronizar.");
				}
			} finally {
				setSyncing(false);
			}
		},
		[user?.id, syncing, refreshCount],
	);

	useEffect(() => {
		refreshCount();
	}, [refreshCount]);

	useEffect(() => {
		const onOnline = () => {
			setIsOnline(true);
			handleSync(true);
		};
		const onOffline = () => setIsOnline(false);

		window.addEventListener("online", onOnline);
		window.addEventListener("offline", onOffline);
		window.addEventListener(OFFLINE_CHANGE_EVENT, refreshCount);
		window.addEventListener(OFFLINE_SYNCED_EVENT, refreshCount);

		if (navigator.onLine && user?.id && getOfflineQueue(user.id).length > 0) {
			handleSync(true);
		}

		return () => {
			window.removeEventListener("online", onOnline);
			window.removeEventListener("offline", onOffline);
			window.removeEventListener(OFFLINE_CHANGE_EVENT, refreshCount);
			window.removeEventListener(OFFLINE_SYNCED_EVENT, refreshCount);
		};
	}, [user?.id, handleSync, refreshCount]);

	if (isOnline && pendingCount === 0) return null;

	return (
		<div
			role="status"
			aria-live="polite"
			className={`offline-bar ${!isOnline ? "offline-bar--offline" : "offline-bar--pending"}`}
		>
			<div className="offline-bar__inner">
				<div className="offline-bar__text">
					{!isOnline ? (
						<WifiOff className="h-4 w-4 shrink-0" aria-hidden="true" />
					) : (
						<CloudUpload className="h-4 w-4 shrink-0" aria-hidden="true" />
					)}
					<span>
						{!isOnline
							? "Sem conexão — operando com dados salvos no aparelho."
							: `${pendingCount} ${pendingCount === 1 ? "alteração pendente" : "alterações pendentes"} para sincronizar.`}
					</span>
					{!isOnline && pendingCount > 0 && (
						<span className="offline-bar__badge font-data">
							{pendingCount} pendente{pendingCount !== 1 ? "s" : ""}
						</span>
					)}
				</div>

				{isOnline && pendingCount > 0 && (
					<Button
						type="button"
						size="sm"
						variant="outline"
						onClick={() => handleSync(false)}
						disabled={syncing}
						aria-disabled={syncing}
						className="h-7 text-xs gap-1.5 shrink-0 focus-visible:ring-2 focus-visible:ring-ring active:scale-[0.98] disabled:opacity-50"
					>
						<RefreshCw
							className={`h-3.5 w-3.5 ${syncing ? "motion-safe:animate-spin" : ""}`}
							aria-hidden="true"
						/>
						{syncing ? "Sincronizando…" : "Sincronizar"}
					</Button>
				)}
			</div>
		</div>
	);
}
