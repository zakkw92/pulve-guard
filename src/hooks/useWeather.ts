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
			console.log(`[Weather API] Buscando clima: ${query}`);
			const resAtual = await fetch(
				`https://api.openweathermap.org/data/2.5/weather?${query}&appid=${API_KEY}&units=metric&lang=pt_br`,
			);
			const dataAtual = await resAtual.json();

			if (!resAtual.ok) {
				const errorMsg =
					dataAtual.message || "Localização não encontrada";
				console.error("[Weather API] Erro na resposta:", errorMsg);
				throw new Error(errorMsg);
			}

			console.log(
				`[Weather API] Clima carregado: ${dataAtual.name}`,
				dataAtual.main,
			);
			setClimaAtual(dataAtual);

			const resPrevisao = await fetch(
				`https://api.openweathermap.org/data/2.5/forecast?${query}&appid=${API_KEY}&units=metric&lang=pt_br`,
			);
			const dataPrevisao = await resPrevisao.json();

			if (resPrevisao.ok) {
				const dadosDiarios = dataPrevisao.list.filter(
					(_: unknown, index: number) => index % 8 === 0,
				);
				console.log(
					`[Weather API] Previsão carregada: ${dadosDiarios.length} dias`,
				);
				setPrevisao(dadosDiarios);
			} else {
				console.warn("[Weather API] Erro ao buscar previsão");
			}
		} catch (err: unknown) {
			const errorMessage =
				(err as Error).message ||
				"Erro ao buscar dados do clima";
			console.error("[Weather API] Erro geral:", errorMessage);
			setError(errorMessage);
		} finally {
			setLoading(false);
		}
	}, []);

	const obterLocalizacaoGPS = useCallback(() => {
		if (!navigator.geolocation) {
			console.warn(
				"[GPS] Geolocalização não disponível no navegador",
			);
			setIsGps(false);
			setCarregandoGps(false);
			fetchClimaPorQuery(`q=${encodeURIComponent(cidadePadrao)},BR`);
			return;
		}

		console.log("[GPS] Iniciando solicitação de localização...");
		setCarregandoGps(true);
		
		navigator.geolocation.getCurrentPosition(
			(position) => {
				const lat = position.coords.latitude;
				const lon = position.coords.longitude;
				console.log(`[GPS] Localização obtida: ${lat}, ${lon}`);
				setIsGps(true);
				setCarregandoGps(false);
				fetchClimaPorQuery(`lat=${lat}&lon=${lon}`);
			},
			(err) => {
				console.error(
					"[GPS] Erro ao obter localização:",
					err.code,
					err.message,
				);
				setIsGps(false);
				setCarregandoGps(false);
				console.log(
					`[GPS] Usando cidade padrão: ${cidadePadrao}`,
				);
				fetchClimaPorQuery(`q=${encodeURIComponent(cidadePadrao)},BR`);
			},
			{ timeout: 20000, maximumAge: 300000, enableHighAccuracy: false },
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
