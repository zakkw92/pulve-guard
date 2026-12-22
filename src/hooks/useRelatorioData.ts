import { useMemo } from "react";
import { parseISO, isWithinInterval, startOfDay, endOfDay } from "date-fns";
import { type Pulverizacao, type Cultura } from "@/lib/db";

export function useRelatorioData(
	pulverizacoes: Pulverizacao[],
	culturas: Cultura[],
	startDate: Date,
	endDate: Date,
) {
	const filtered = useMemo(() => {
		const start = startOfDay(startDate);
		const end = endOfDay(endDate);
		if (start > end) return [];
		return pulverizacoes.filter((i) => {
			const d = parseISO(i.data);
			return isWithinInterval(d, { start, end });
		});
	}, [pulverizacoes, startDate, endDate]);

	const total = filtered.length;
	const concluidas = useMemo(
		() => filtered.filter((i) => i.concluida).length,
		[filtered],
	);
	const pendentes = total - concluidas;
	const taxaConclusao = total > 0 ? Math.round((concluidas / total) * 100) : 0;

	const porCultura = useMemo(() => {
		const culturasById = new Map(culturas.map((c) => [c.id, c]));
		const map = new Map<
			string,
			{ total: number; concluidas: number; nome: string; cor: string }
		>();
		filtered.forEach((i) => {
			const c = culturasById.get(i.cultura_id);
			const nome = c?.nome || "Desconhecida";
			const cor = c?.cor || "#2E7D32";
			if (!map.has(i.cultura_id))
				map.set(i.cultura_id, { total: 0, concluidas: 0, nome, cor });
			const entry = map.get(i.cultura_id)!;
			entry.total++;
			if (i.concluida) entry.concluidas++;
		});
		return Array.from(map.values()).sort((a, b) => b.total - a.total);
	}, [filtered, culturas]);

	const barData = useMemo(
		() =>
			porCultura.map((c) => ({
				nome: c.nome,
				Total: c.total,
				Concluídas: c.concluidas,
				cor: c.cor,
			})),
		[porCultura],
	);

	return {
		filtered,
		total,
		concluidas,
		pendentes,
		taxaConclusao,
		porCultura,
		barData,
	};
}
