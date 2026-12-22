import { ForecastItem } from "@/types/forecast-item.types";
import { useState, useEffect, useCallback, useRef } from "react";

const API_KEY = import.meta.env.VITE_FORECAST_API_KEY;

export interface Coords {
	lat: number;
	lon: number;
}

export interface ClimaAtual {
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
	rain?: {
		"1h"?: number;
		"3h"?: number;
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
	const requestIdRef = useRef(0);
	const abortRef = useRef<AbortController | null>(null);

	const fetchClimaPorQuery = useCallback(async (query: string) => {
		if (!API_KEY) {
			setError("Chave da API meteorológica não configurada");
			setLoading(false);
			return;
		}

		abortRef.current?.abort();
		const controller = new AbortController();
		abortRef.current = controller;
		const reqId = ++requestIdRef.current;

		setLoading(true);
		setError("");
		try {
			const [resAtual, resPrevisao] = await Promise.all([
				fetch(
					`https://api.openweathermap.org/data/2.5/weather?${query}&appid=${API_KEY}&units=metric&lang=pt_br`,
					{ signal: controller.signal },
				),
				fetch(
					`https://api.openweathermap.org/data/2.5/forecast?${query}&appid=${API_KEY}&units=metric&lang=pt_br`,
					{ signal: controller.signal },
				),
			]);

			const dataAtual = await resAtual.json();
			if (reqId !== requestIdRef.current) return;

			if (!resAtual.ok) {
				throw new Error(dataAtual.message || "Localização não encontrada");
			}

			setClimaAtual(dataAtual);

			if (resPrevisao.ok) {
				const dataPrevisao = await resPrevisao.json();
				if (reqId !== requestIdRef.current) return;
				const dadosDiarios = Array.isArray(dataPrevisao.list)
					? dataPrevisao.list.filter((_: unknown, index: number) => index % 8 === 0)
					: [];
				setPrevisao(dadosDiarios);
			}
		} catch (err: unknown) {
			if ((err as Error)?.name === "AbortError" || reqId !== requestIdRef.current) return;
			setError((err as Error).message || "Erro ao buscar dados do clima");
		} finally {
			if (reqId === requestIdRef.current) {
				setLoading(false);
			}
		}
	}, []);

	const obterLocalizacaoGPS = useCallback(() => {
		if (!navigator.geolocation) {
			setIsGps(false);
			setCarregandoGps(false);
			fetchClimaPorQuery(`q=${encodeURIComponent(cidadePadrao)},BR`);
			return;
		}

		const gpsRequestId = ++requestIdRef.current;
		setCarregandoGps(true);

		navigator.geolocation.getCurrentPosition(
			(position) => {
				if (gpsRequestId !== requestIdRef.current) return;
				const { latitude: lat, longitude: lon } = position.coords;
				setIsGps(true);
				setCarregandoGps(false);
				fetchClimaPorQuery(`lat=${lat}&lon=${lon}`);
			},
			() => {
				if (gpsRequestId !== requestIdRef.current) return;
				setIsGps(false);
				setCarregandoGps(false);
				fetchClimaPorQuery(`q=${encodeURIComponent(cidadePadrao)},BR`);
			},
			{ timeout: 20000, maximumAge: 300000, enableHighAccuracy: false },
		);
	}, [cidadePadrao, fetchClimaPorQuery]);

	useEffect(() => {
		obterLocalizacaoGPS();
		return () => abortRef.current?.abort();
	}, [obterLocalizacaoGPS]);

	const alterarCidade = useCallback(
		(novaCidade: string) => {
			if (!novaCidade.trim()) return;
			setCidade(novaCidade);
			setIsGps(false);
			setCarregandoGps(false);
			fetchClimaPorQuery(`q=${encodeURIComponent(novaCidade)},BR`);
		},
		[fetchClimaPorQuery],
	);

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
