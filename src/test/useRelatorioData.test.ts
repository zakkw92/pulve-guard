import { describe, it, expect } from "vitest";
import { renderHook } from "@testing-library/react";
import { useRelatorioData } from "../hooks/useRelatorioData";
import type { Cultura, Pulverizacao } from "../lib/db";

const culturas: Cultura[] = [
	{ id: "c1", user_id: "u1", nome: "Soja", cor: "#1B5E20", created_at: "", updated_at: "" },
	{ id: "c2", user_id: "u1", nome: "Milho", cor: "#E65100", created_at: "", updated_at: "" },
];

const pulverizacoes: Pulverizacao[] = [
	{
		id: "p1",
		user_id: "u1",
		cultura_id: "c1",
		data: "2026-12-10",
		horario: "06:00:00",
		produto: "Opera",
		dosagem: "0.5 L/ha",
		volume_calda: "150 L",
		observacao: "",
		concluida: true,
		created_at: "",
		updated_at: "",
	},
	{
		id: "p2",
		user_id: "u1",
		cultura_id: "c1",
		data: "2026-12-15",
		horario: "07:00:00",
		produto: "Heat",
		dosagem: "50 g/ha",
		volume_calda: "150 L",
		observacao: "",
		concluida: false,
		created_at: "",
		updated_at: "",
	},
	{
		id: "p3",
		user_id: "u1",
		cultura_id: "c2",
		data: "2026-11-20",
		horario: "08:00:00",
		produto: "Atrazina",
		dosagem: "2 L/ha",
		volume_calda: "200 L",
		observacao: "",
		concluida: true,
		created_at: "",
		updated_at: "",
	},
];

describe("useRelatorioData", () => {
	it("calcula KPIs e agrupamento por cultura dentro do período", () => {
		const { result } = renderHook(() =>
			useRelatorioData(
				pulverizacoes,
				culturas,
				new Date("2026-12-01T12:00:00"),
				new Date("2026-12-31T12:00:00"),
			),
		);

		expect(result.current.total).toBe(2);
		expect(result.current.concluidas).toBe(1);
		expect(result.current.pendentes).toBe(1);
		expect(result.current.taxaConclusao).toBe(50);
		expect(result.current.porCultura).toHaveLength(1);
		expect(result.current.porCultura[0].nome).toBe("Soja");
	});

	it("não quebra quando startDate é maior que endDate", () => {
		const { result } = renderHook(() =>
			useRelatorioData(
				pulverizacoes,
				culturas,
				new Date("2026-12-31"),
				new Date("2026-12-01"),
			),
		);

		expect(result.current.total).toBe(0);
		expect(result.current.taxaConclusao).toBe(0);
	});
});
