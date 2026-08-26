import { ForecastItem } from "@/types/forecast-item.types";
import { useState, useEffect, useCallback } from "react";

const API_KEY = import.meta.env.VITE_FORECAST_API_KEY;

export interface Coords {
	lat: number;
	lon: number;
}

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
	const [isGps, setIsGps] = useState<boolean>(false);
	const [climaAtual, setClimaAtual] = useState<ClimaAtual | null>(null);
	const [previsao, setPrevisao] = useState<ForecastItem[]>([]);
	const [loading, setLoading] = useState<boolean>(true);
	const [carregandoGps, setCarregandoGps] = useState<boolean>(false);
	const [error, setError] = useState<string>("");

	const fetchClimaPorQuery = useCallback(async (query: string) => {
		setLoading(true);
		setError("");
		try {
			const resAtual = await fetch(
				`https://api.openweathermap.org/data/2.5/weather?${query}&appid=${API_KEY}&units=metric&lang=pt_br`,
			);
			const dataAtual = await resAtual.json();

			if (!resAtual.ok) {
				throw new Error(
					dataAtual.message || "Localização não encontrada",
				);
			}

			setClimaAtual(dataAtual);

			const resPrevisao = await fetch(
				`https://api.openweathermap.org/data/2.5/forecast?${query}&appid=${API_KEY}&units=metric&lang=pt_br`,
			);
			const dataPrevisao = await resPrevisao.json();

			if (resPrevisao.ok) {
				const dadosDiarios = dataPrevisao.list.filter(
					(_: unknown, index: number) => index % 8 === 0,
				);
				setPrevisao(dadosDiarios);
			}
		} catch (err: unknown) {
			setError((err as Error).message || "Erro ao buscar dados do clima");
		} finally {
			setLoading(false);
		}
	}, []);

	const obterLocalizacaoGPS = useCallback(() => {
		if (!navigator.geolocation) {
			fetchClimaPorQuery(`q=${encodeURIComponent(cidadePadrao)},BR`);
			return;
		}

		setCarregandoGps(true);
		navigator.geolocation.getCurrentPosition(
			(position) => {
				const lat = position.coords.latitude;
				const lon = position.coords.longitude;
				setIsGps(true);
				setCarregandoGps(false);
				fetchClimaPorQuery(`lat=${lat}&lon=${lon}`);
			},
			(_err) => {
				setIsGps(false);
				setCarregandoGps(false);
				fetchClimaPorQuery(`q=${encodeURIComponent(cidadePadrao)},BR`);
			},
			{ timeout: 10000, maximumAge: 300000 },
		);
	}, [cidadePadrao, fetchClimaPorQuery]);

	useEffect(() => {
		obterLocalizacaoGPS();
	}, [obterLocalizacaoGPS]);

	const alterarCidade = (novaCidade: string) => {
		if (!novaCidade.trim()) return;
		setCidade(novaCidade);
		setIsGps(false);
		fetchClimaPorQuery(`q=${encodeURIComponent(novaCidade)},BR`);
	};

	return {
		climaAtual,
		previsao,
		loading,
		carregandoGps,
		error,
		isGps,
		cidade,
		alterarCidade,
		obterLocalizacaoGPS,
	};
}
