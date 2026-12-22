import { describe, it, expect } from "vitest";
import {
	avaliarJanelaPulverizacao,
	encontrarMelhorJanela,
} from "../lib/janelaPulverizacao";
import type { ForecastItem } from "../types/forecast-item.types";

describe("janelaPulverizacao", () => {
	it("classifica como ideal quando vento, umidade e temperatura estão na faixa recomendada", () => {
		const res = avaliarJanelaPulverizacao({
			tempC: 24,
			umidade: 65,
			ventoKmh: 7,
			weatherMain: "Clear",
		});
		expect(res.status).toBe("ideal");
		expect(res.score).toBe(100);
	});

	it("classifica como evitar quando há vento acima de 15 km/h (risco de deriva)", () => {
		const res = avaliarJanelaPulverizacao({
			tempC: 24,
			umidade: 65,
			ventoKmh: 18,
			weatherMain: "Clouds",
		});
		expect(res.status).toBe("evitar");
		expect(res.motivos.some((m) => m.includes("deriva"))).toBe(true);
	});

	it("classifica como evitar com umidade abaixo de 50% ou chuva", () => {
		expect(
			avaliarJanelaPulverizacao({ tempC: 26, umidade: 42, ventoKmh: 6 }).status,
		).toBe("evitar");

		expect(
			avaliarJanelaPulverizacao({
				tempC: 22,
				umidade: 80,
				ventoKmh: 5,
				weatherMain: "Rain",
			}).status,
		).toBe("evitar");
	});

	it("alerta sobre inversão térmica quando o vento está abaixo de 3 km/h", () => {
		const res = avaliarJanelaPulverizacao({
			tempC: 22,
			umidade: 65,
			ventoKmh: 1.5,
		});
		expect(res.status).toBe("atencao");
		expect(res.motivos.some((m) => m.includes("inversão térmica"))).toBe(true);
	});

	it("seleciona a melhor janela futura na previsão", () => {
		const mk = (dt: number, temp: number, humidity: number, speedMs: number, main: string): ForecastItem => ({
			dt,
			main: { temp, feels_like: temp, temp_min: temp, temp_max: temp, pressure: 1013, humidity },
			weather: [{ id: 800, main, description: main, icon: "01d" }],
			wind: { speed: speedMs },
		});

		const previsao = [
			mk(1000, 36, 40, 6, "Clear"), // evitar (quente, seco, vento 21.6 km/h)
			mk(2000, 23, 68, 2, "Clouds"), // ideal (vento 7.2 km/h)
			mk(3000, 22, 75, 2, "Rain"), // evitar (chuva)
		];

		const melhor = encontrarMelhorJanela(previsao);
		expect(melhor?.item.dt).toBe(2000);
		expect(melhor?.avaliacao.status).toBe("ideal");
	});
});
