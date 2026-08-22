import { useState, useEffect } from "react";
import { ForecastItem } from "@/types/forecast-item.types";

const API_KEY = import.meta.env.VITE_FORECAST_API_KEY;

interface ClimaAtual {
	name: string;
	main: {
		temp: number;
		feels_like: number;
		temp_min: number;
		temp_max: number;
		pressure: number;
		humidity: number;
	};
	weather: {
		id: number;
		main: string;
		description: string;
		icon: string;
	}[];
	wind: {
		speed: number;
		deg?: number;
		gust?: number;
	};
}

export function useWeather(cidadePadrao: string = "Passo Fundo") {
	const [cidade, setCidade] = useState<string>(cidadePadrao);
	const [climaAtual, setClimaAtual] = useState<ClimaAtual | null>(null);
	const [previsao, setPrevisao] = useState<ForecastItem[]>([]);
	const [loading, setLoading] = useState<boolean>(true);
	const [error, setError] = useState<string>("");

	useEffect(() => {
		if (!cidade) return;

		const fetchClima = async () => {
			setLoading(true);
			setError("");

			try {
				const resAtual = await fetch(
					`https://api.openweathermap.org/data/2.5/weather?q=${cidade},BR&appid=${API_KEY}&units=metric&lang=pt_br`,
				);
				const dataAtual = await resAtual.json();

				if (!resAtual.ok) {
					throw new Error(
						dataAtual.message || "Cidade não encontrada",
					);
				}

				setClimaAtual(dataAtual);
				const resPrevisao = await fetch(
					`https://api.openweathermap.org/data/2.5/forecast?q=${cidade},BR&appid=${API_KEY}&units=metric&lang=pt_br`,
				);
				const dataPrevisao = await resPrevisao.json();

				if (resPrevisao.ok) {
					const dadosDiarios = (
						dataPrevisao.list as ForecastItem[]
					).filter(
						(_: ForecastItem, index: number) => index % 8 === 0,
					);
					setPrevisao(dadosDiarios);
					console.log("Previsão:", dadosDiarios);
				}
			} catch (err: unknown) {
				setError(
					err instanceof Error
						? err.message
						: "Erro ao buscar dados do clima",
				);
			} finally {
				setLoading(false);
			}
		};

		fetchClima();
	}, [cidade]);

	return {
		climaAtual,
		previsao,
		loading,
		error,
		setCidade,
	};
}
