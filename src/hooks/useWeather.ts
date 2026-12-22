import { ForecastItem } from "@/types/forecast-item.types";
import { supabase } from "@/integrations/supabase/client";
import { useState, useEffect, useCallback, useRef } from "react";

const WEATHER_CACHE_KEY = "pulveguard_weather_cache_v1";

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

interface WeatherCache {
	climaAtual: ClimaAtual;
	previsao: ForecastItem[];
	cachedAt: number;
}

function readWeatherCache(): WeatherCache | null {
	try {
		const raw = localStorage.getItem(WEATHER_CACHE_KEY);
		if (!raw) return null;
		const parsed = JSON.parse(raw) as WeatherCache;
		if (!parsed?.climaAtual?.main) return null;
		return parsed;
	} catch {
		return null;
	}
}

function writeWeatherCache(climaAtual: ClimaAtual, previsao: ForecastItem[]) {
	try {
		localStorage.setItem(
			WEATHER_CACHE_KEY,
			JSON.stringify({ climaAtual, previsao, cachedAt: Date.now() }),
		);
	} catch {
		// Ignora erro de quota no storage
	}
}

export function useWeather(cidadePadrao: string = "Passo Fundo") {
	const initialCache = readWeatherCache();
	const [cidade, setCidade] = useState<string>(cidadePadrao);
	const [isGps, setIsGps] = useState<boolean>(false);
	const [climaAtual, setClimaAtual] = useState<ClimaAtual | null>(
		initialCache?.climaAtual ?? null,
	);
	const [previsao, setPrevisao] = useState<ForecastItem[]>(
		initialCache?.previsao ?? [],
	);
	const [loading, setLoading] = useState<boolean>(!initialCache);
	const [carregandoGps, setCarregandoGps] = useState<boolean>(false);
	const [error, setError] = useState<string>("");
	const requestIdRef = useRef(0);
	const abortRef = useRef<AbortController | null>(null);

	const fetchClimaPorQuery = useCallback(async (query: string) => {
		abortRef.current?.abort();
		const controller = new AbortController();
		abortRef.current = controller;
		const reqId = ++requestIdRef.current;

		setLoading(true);
		setError("");

		try {
			const { data: sessionData } = await supabase.auth.getSession();
			const token = sessionData.session?.access_token;
			if (!token) {
				throw new Error("Sessão necessária para consultar o clima");
			}

			const res = await fetch(`/api/clima/previsao?${query}`, {
				headers: { Authorization: `Bearer ${token}` },
				signal: controller.signal,
			});

			const payload = (await res.json().catch(() => null)) as {
				climaAtual?: ClimaAtual;
				previsao?: ForecastItem[];
				error?: string;
			} | null;

			if (reqId !== requestIdRef.current) return;

			if (!res.ok || !payload?.climaAtual) {
				throw new Error(payload?.error || "Localização não encontrada");
			}

			const listaPrevisao = Array.isArray(payload.previsao)
				? payload.previsao
				: [];
			setClimaAtual(payload.climaAtual);
			setPrevisao(listaPrevisao);
			writeWeatherCache(payload.climaAtual, listaPrevisao);
		} catch (err: unknown) {
			if (
				(err as Error)?.name === "AbortError" ||
				reqId !== requestIdRef.current
			) {
				return;
			}
			const cached = readWeatherCache();
			if (cached) {
				setClimaAtual(cached.climaAtual);
				setPrevisao(cached.previsao);
				setError("");
			} else {
				setError((err as Error).message || "Erro ao buscar dados do clima");
			}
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
