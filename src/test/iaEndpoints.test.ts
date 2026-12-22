import { describe, it, expect, vi, afterEach } from "vitest";
import { POST as agendarPost } from "../../api/ia/agendar";
import { POST as lerProdutoPost } from "../../api/ia/ler-produto";
import { POST as relatorioPost } from "../../api/ia/relatorio";

function mockAuthAndGemini(geminiText: string) {
	process.env.VITE_SUPABASE_URL = "https://example.supabase.co";
	process.env.VITE_SUPABASE_ANON_KEY = "anon-key";
	process.env.GEMINI_API_KEY = "test-key";

	return vi
		.spyOn(globalThis, "fetch")
		.mockResolvedValueOnce(
			new Response(JSON.stringify({ id: "u1" }), { status: 200 }),
		)
		.mockResolvedValueOnce(
			new Response(
				JSON.stringify({
					candidates: [{ content: { parts: [{ text: geminiText }] } }],
				}),
				{ status: 200 },
			),
		);
}

describe("Endpoints de IA na Vercel", () => {
	afterEach(() => {
		vi.restoreAllMocks();
		delete process.env.GEMINI_API_KEY;
		delete process.env.VITE_SUPABASE_URL;
		delete process.env.VITE_SUPABASE_ANON_KEY;
	});

	it("POST /api/ia/agendar extrai campos estruturados do comando em voz/texto", async () => {
		mockAuthAndGemini(
			JSON.stringify({
				culturaId: "c1",
				data: "2026-12-23",
				horario: "06:00",
				produto: "Opera",
				dosagem: "1.5 L/ha",
				volumeCalda: "150 L",
				observacao: null,
			}),
		);

		const req = new Request("https://pulve-guard.vercel.app/api/ia/agendar", {
			method: "POST",
			headers: {
				Authorization: "Bearer valid-jwt",
				"Content-Type": "application/json",
			},
			body: JSON.stringify({
				texto: "Amanhã às 6h passar 1.5 L/ha de Opera na Soja com 150 L de calda",
				dataReferencia: "2026-12-22",
				culturas: [{ id: "c1", nome: "Soja" }],
			}),
		});

		const res = await agendarPost(req);
		expect(res.status).toBe(200);
		const data = await res.json();
		expect(data.culturaId).toBe("c1");
		expect(data.data).toBe("2026-12-23");
		expect(data.horario).toBe("06:00");
		expect(data.produto).toBe("Opera");
	});

	it("POST /api/ia/ler-produto normaliza categoria e unidade válidas da foto", async () => {
		mockAuthAndGemini(
			JSON.stringify({
				nome: "ROUNDUP ORIGINAL",
				categoria: "Herbicida",
				quantidade_atual: 20,
				unidade: "L",
				estoque_minimo: 5,
			}),
		);

		const req = new Request("https://pulve-guard.vercel.app/api/ia/ler-produto", {
			method: "POST",
			headers: {
				Authorization: "Bearer valid-jwt",
				"Content-Type": "application/json",
			},
			body: JSON.stringify({
				imageBase64: "dGVzdA==",
				mimeType: "image/jpeg",
			}),
		});

		const res = await lerProdutoPost(req);
		expect(res.status).toBe(200);
		const data = await res.json();
		expect(data.nome).toBe("ROUNDUP ORIGINAL");
		expect(data.categoria).toBe("Herbicida");
		expect(data.quantidade_atual).toBe(20);
		expect(data.unidade).toBe("L");
	});

	it("POST /api/ia/relatorio retorna diagnóstico executivo", async () => {
		mockAuthAndGemini("• Taxa de conclusão em 80%.\n• Repor Opera com urgência.");

		const req = new Request("https://pulve-guard.vercel.app/api/ia/relatorio", {
			method: "POST",
			headers: {
				Authorization: "Bearer valid-jwt",
				"Content-Type": "application/json",
			},
			body: JSON.stringify({
				periodo: "01/12/2026 a 31/12/2026",
				total: 10,
				concluidas: 8,
				pendentes: 2,
				taxaConclusao: 80,
			}),
		});

		const res = await relatorioPost(req);
		expect(res.status).toBe(200);
		const data = await res.json();
		expect(data.diagnostico).toContain("80%");
	});
});
