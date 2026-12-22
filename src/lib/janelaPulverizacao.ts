import type { ForecastItem } from "@/types/forecast-item.types";

export type StatusJanela = "ideal" | "atencao" | "evitar";

export interface CondicaoClimatica {
	tempC: number;
	umidade: number;
	ventoKmh: number;
	weatherMain?: string;
	chuvaMm?: number;
	probChuva?: number; // 0..1
}

export interface AvaliacaoJanela {
	status: StatusJanela;
	titulo: string;
	motivos: string[];
	score: number; // 0..100
}

const RAIN_CONDITIONS = new Set(["Rain", "Thunderstorm", "Drizzle", "Squall"]);

export function avaliarJanelaPulverizacao(c: CondicaoClimatica): AvaliacaoJanela {
	const motivos: string[] = [];
	let severidade = 0; // 0 = ideal, 1 = atencao, 2 = evitar
	let score = 100;

	const temChuva =
		(c.weatherMain ? RAIN_CONDITIONS.has(c.weatherMain) : false) ||
		(c.chuvaMm !== undefined && c.chuvaMm > 0) ||
		(c.probChuva !== undefined && c.probChuva >= 0.5);

	if (temChuva) {
		severidade = 2;
		score -= 50;
		motivos.push("Risco de chuva / lavagem do produto");
	} else if (c.probChuva !== undefined && c.probChuva >= 0.3) {
		severidade = Math.max(severidade, 1);
		score -= 15;
		motivos.push(`Probabilidade moderada de chuva (${Math.round(c.probChuva * 100)}%)`);
	}

	if (c.ventoKmh > 15) {
		severidade = 2;
		score -= 40;
		motivos.push(`Vento forte (${Math.round(c.ventoKmh)} km/h) — alto risco de deriva`);
	} else if (c.ventoKmh > 10) {
		severidade = Math.max(severidade, 1);
		score -= 20;
		motivos.push(`Vento moderado (${Math.round(c.ventoKmh)} km/h) — prefira gotas grossas`);
	} else if (c.ventoKmh < 3) {
		severidade = Math.max(severidade, 1);
		score -= 15;
		motivos.push(`Vento muito fraco (${c.ventoKmh.toFixed(1)} km/h) — risco de inversão térmica`);
	}

	if (c.umidade < 50) {
		severidade = 2;
		score -= 35;
		motivos.push(`Umidade muito baixa (${Math.round(c.umidade)}%) — alta evaporação de gotas`);
	} else if (c.umidade < 55) {
		severidade = Math.max(severidade, 1);
		score -= 15;
		motivos.push(`Umidade no limite (${Math.round(c.umidade)}%)`);
	} else if (c.umidade > 90) {
		severidade = Math.max(severidade, 1);
		score -= 10;
		motivos.push(`Umidade muito alta (${Math.round(c.umidade)}%) — risco de escorrimento`);
	}

	if (c.tempC > 35) {
		severidade = 2;
		score -= 35;
		motivos.push(`Temperatura crítica (${Math.round(c.tempC)}°C) — evaporação severa`);
	} else if (c.tempC > 30) {
		severidade = Math.max(severidade, 1);
		score -= 15;
		motivos.push(`Temperatura elevada (${Math.round(c.tempC)}°C) — evite horas mais quentes`);
	} else if (c.tempC < 10) {
		severidade = Math.max(severidade, 1);
		score -= 15;
		motivos.push(`Temperatura baixa (${Math.round(c.tempC)}°C) — absorção reduzida`);
	}

	if (motivos.length === 0) {
		motivos.push("Vento, umidade e temperatura dentro da faixa ideal (Embrapa/ANDEF)");
	}

	const status: StatusJanela =
		severidade === 2 ? "evitar" : severidade === 1 ? "atencao" : "ideal";

	const titulo =
		status === "ideal"
			? "Ideal para pulverizar"
			: status === "atencao"
				? "Atenção na aplicação"
				: "Evitar pulverização";

	return {
		status,
		titulo,
		motivos,
		score: Math.max(0, Math.min(100, score)),
	};
}

export function encontrarMelhorJanela(
	previsao: ForecastItem[],
): { item: ForecastItem; avaliacao: AvaliacaoJanela } | null {
	if (!previsao.length) return null;

	let melhor: { item: ForecastItem; avaliacao: AvaliacaoJanela } | null = null;

	for (const item of previsao) {
		const avaliacao = avaliarJanelaPulverizacao({
			tempC: item.main.temp,
			umidade: item.main.humidity,
			ventoKmh: (item.wind?.speed ?? 0) * 3.6,
			weatherMain: item.weather?.[0]?.main,
			probChuva: item.pop,
		});

		if (!melhor || avaliacao.score > melhor.avaliacao.score) {
			melhor = { item, avaliacao };
		}
	}

	return melhor;
}
