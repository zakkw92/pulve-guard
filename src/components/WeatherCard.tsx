import { useState, useMemo, useEffect } from "react";
import { useWeather } from "@/hooks/useWeather";
import {
	CloudRain,
	Wind,
	Droplets,
	Sun,
	Loader2,
	Navigation,
	MapPin,
	Search,
	Sparkles,
	CheckCircle2,
	AlertTriangle,
	XCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { ForecastItem } from "@/types/forecast-item.types";
import {
	avaliarJanelaPulverizacao,
	encontrarMelhorJanela,
} from "@/lib/janelaPulverizacao";
import { api } from "@/services/api";
import "@/styles/WeatherCard.css";

interface WeatherCardProps {
	forceWhiteText?: boolean;
}

export function WeatherCard({ forceWhiteText = false }: WeatherCardProps) {
	const {
		climaAtual,
		previsao,
		loading,
		carregandoGps,
		error,
		isGps,
		alterarCidade,
		obterLocalizacaoGPS,
	} = useWeather("Passo Fundo");

	const [buscaCidade, setBuscaCidade] = useState("");
	const [mostrarBusca, setMostrarBusca] = useState(false);
	const [produtoAnalise, setProdutoAnalise] = useState("");
	const [iaRecomendacao, setIaRecomendacao] = useState<string | null>(null);
	const [iaErro, setIaErro] = useState<string | null>(null);
	const [iaLoading, setIaLoading] = useState(false);

	const ventoKmh =
		climaAtual?.wind?.speed !== undefined ? climaAtual.wind.speed * 3.6 : 0;

	const avaliacaoAtual = useMemo(() => {
		if (!climaAtual) return null;
		return avaliarJanelaPulverizacao({
			tempC: climaAtual.main.temp,
			umidade: climaAtual.main.humidity,
			ventoKmh,
			weatherMain: climaAtual.weather?.[0]?.main,
			chuvaMm: climaAtual.rain?.["1h"] ?? climaAtual.rain?.["3h"],
		});
	}, [climaAtual, ventoKmh]);

	const melhorJanela = useMemo(
		() => encontrarMelhorJanela(previsao.slice(0, 4)),
		[previsao],
	);

	useEffect(() => {
		setIaRecomendacao(null);
		setIaErro(null);
	}, [climaAtual?.name]);

	const handleAnalisarComIA = async () => {
		if (!climaAtual || !avaliacaoAtual) return;
		setIaLoading(true);
		setIaErro(null);
		try {
			const res = await api.post<{ recomendacao: string }>("/clima/analise", {
				cidade: climaAtual.name,
				tempC: climaAtual.main.temp,
				umidade: climaAtual.main.humidity,
				ventoKmh,
				descricao: climaAtual.weather?.[0]?.description ?? "",
				produto: produtoAnalise.trim() || undefined,
				statusJanela: avaliacaoAtual.titulo,
				motivos: avaliacaoAtual.motivos,
				previsao: previsao.slice(0, 4).map((item) => ({
					dia: new Date(item.dt * 1000).toLocaleDateString("pt-BR", {
						weekday: "short",
						day: "2-digit",
					}),
					tempC: item.main.temp,
					umidade: item.main.humidity,
					ventoKmh: (item.wind?.speed ?? 0) * 3.6,
					descricao: item.weather?.[0]?.description ?? "",
					probChuva: item.pop,
				})),
			});
			setIaRecomendacao(res.recomendacao);
		} catch (err: unknown) {
			setIaErro(
				(err as Error).message ||
					"Não foi possível gerar a análise com IA no momento.",
			);
		} finally {
			setIaLoading(false);
		}
	};

	const handleSearchSubmit = (e: React.FormEvent) => {
		e.preventDefault();
		if (buscaCidade.trim()) {
			alterarCidade(buscaCidade.trim());
			setMostrarBusca(false);
			setBuscaCidade("");
		}
	};

	if (loading || carregandoGps) {
		return (
			<div
				className={`weather-card-loading ${forceWhiteText ? "dark" : "light"}`}
			>
				<Loader2 />
				<span className="weather-card-loading-text">
					{carregandoGps
						? "Obtendo sua localização GPS..."
						: "Carregando clima em tempo real..."}
				</span>
			</div>
		);
	}

	if (error) {
		return (
			<div className="weather-card-error">
				<p>Não foi possível carregar a previsão do tempo: {error}</p>
				<Button
					variant="outline"
					size="sm"
					onClick={obterLocalizacaoGPS}
					className="weather-card-error-button gap-2"
				>
					<Navigation className="h-3.5 w-3.5" />
					Tentar minha localização novamente
				</Button>
			</div>
		);
	}

	return (
		<div
			className={`weather-card-container ${forceWhiteText ? "dark" : "light"}`}
		>
			<div className={`weather-card-header ${forceWhiteText ? "dark" : "light"}`}>
				<div className="weather-card-title-section">
					<h3
						className={`weather-card-title ${forceWhiteText ? "dark" : "light"}`}
					>
						<Sun className="h-5 w-5 text-amber-400" />
						Condições Climáticas
					</h3>
					<div className="weather-card-location-info">
						<span
							className={`weather-card-location-text ${forceWhiteText ? "dark" : "light"}`}
						>
							{isGps ? (
								<span className="weather-card-gps-badge">
									<Navigation className="h-3 w-3 fill-emerald-400" />
									GPS Ativo
								</span>
							) : (
								<span
									className={`weather-card-city-badge ${forceWhiteText ? "dark" : "light"}`}
								>
									<MapPin className="h-3 w-3" />
									Cidade
								</span>
							)}
							<strong
								className={`weather-card-city-name ${forceWhiteText ? "dark" : "light"}`}
							>
								{climaAtual?.name}
							</strong>
						</span>

						<button
							onClick={obterLocalizacaoGPS}
							title="Usar minha localização GPS atual"
							className={`weather-card-gps-button ${forceWhiteText ? "dark" : "light"}`}
						>
							<Navigation />
							GPS
						</button>
						<span
							className={`weather-card-separator ${forceWhiteText ? "dark" : "light"}`}
						>
							•
						</span>
						<button
							onClick={() => setMostrarBusca(!mostrarBusca)}
							className={`weather-card-change-city-button ${forceWhiteText ? "dark" : "light"}`}
						>
							<Search />
							Mudar cidade
						</button>
					</div>
				</div>

				{climaAtual?.main?.temp !== undefined && (
					<div className="weather-card-temp-section">
						<span
							className={`weather-card-temp ${forceWhiteText ? "dark" : "light"}`}
						>
							{Math.round(climaAtual.main.temp)}°C
						</span>
						<p
							className={`weather-card-description ${forceWhiteText ? "dark" : "light"}`}
						>
							{climaAtual.weather?.[0]?.description}
						</p>
					</div>
				)}
			</div>

			{mostrarBusca && (
				<div className={`weather-card-search-dialog active`}>
					<div
						className={`weather-card-search-modal ${forceWhiteText ? "dark" : "light"}`}
					>
						<button
							type="button"
							onClick={() => {
								setMostrarBusca(false);
								setBuscaCidade("");
							}}
							className={`weather-card-search-modal-close ${forceWhiteText ? "dark" : "light"}`}
						>
							✕
						</button>
						<h3
							className={`weather-card-search-modal-header ${forceWhiteText ? "dark" : "light"}`}
						>
							<MapPin className="h-5 w-5" />
							Selecionar Cidade
						</h3>
						<form
							onSubmit={handleSearchSubmit}
							className="weather-card-search-modal-form"
						>
							<input
								type="text"
								placeholder="Digite o nome da cidade..."
								value={buscaCidade}
								onChange={(e) => setBuscaCidade(e.target.value)}
								className={`weather-card-search-modal-input ${forceWhiteText ? "dark" : "light"}`}
								autoFocus
							/>
							<button
								type="submit"
								className="weather-card-search-modal-button"
							>
								Buscar
							</button>
						</form>
					</div>
				</div>
			)}

			<div
				className={`weather-card-details-grid ${forceWhiteText ? "dark" : "light"}`}
			>
				<div
					className={`weather-card-detail-item ${forceWhiteText ? "dark" : "light"}`}
				>
					<Droplets className="weather-card-detail-icon weather-card-icon-humidity" />
					<div>
						<span
							className={`weather-card-detail-label ${forceWhiteText ? "dark" : "light"}`}
						>
							Umidade
						</span>
						<strong
							className={`weather-card-detail-value ${forceWhiteText ? "dark" : "light"}`}
						>
							{climaAtual?.main?.humidity}%
						</strong>
					</div>
				</div>

				<div
					className={`weather-card-detail-item ${forceWhiteText ? "dark" : "light"}`}
				>
					<Wind className="weather-card-detail-icon weather-card-icon-wind" />
					<div>
						<span
							className={`weather-card-detail-label ${forceWhiteText ? "dark" : "light"}`}
						>
							Vento
						</span>
						<strong
							className={`weather-card-detail-value ${forceWhiteText ? "dark" : "light"}`}
						>
							{climaAtual?.wind?.speed !== undefined
								? `${Math.round(climaAtual.wind.speed * 3.6)} km/h`
								: "--"}
						</strong>
					</div>
				</div>

				<div
					className={`weather-card-detail-item ${forceWhiteText ? "dark" : "light"}`}
				>
					<CloudRain className="weather-card-detail-icon weather-card-icon-rain" />
					<div>
						<span
							className={`weather-card-detail-label ${forceWhiteText ? "dark" : "light"}`}
						>
							Sensação
						</span>
						<strong
							className={`weather-card-detail-value ${forceWhiteText ? "dark" : "light"}`}
						>
							{Math.round(climaAtual?.main?.feels_like ?? 0)}°C
						</strong>
					</div>
				</div>
			</div>

			{avaliacaoAtual && (
				<div
					className={`weather-card-spray-window weather-card-spray-window--${avaliacaoAtual.status} ${forceWhiteText ? "dark" : "light"}`}
				>
					<div className="weather-card-spray-header">
						<div className="weather-card-spray-status">
							{avaliacaoAtual.status === "ideal" ? (
								<CheckCircle2 className="h-4 w-4 shrink-0" />
							) : avaliacaoAtual.status === "atencao" ? (
								<AlertTriangle className="h-4 w-4 shrink-0" />
							) : (
								<XCircle className="h-4 w-4 shrink-0" />
							)}
							<strong>{avaliacaoAtual.titulo}</strong>
						</div>
						<span className="weather-card-spray-score">
							Índice {avaliacaoAtual.score}/100
						</span>
					</div>

					<ul className="weather-card-spray-reasons">
						{avaliacaoAtual.motivos.map((motivo, idx) => (
							<li key={idx}>{motivo}</li>
						))}
					</ul>

					{avaliacaoAtual.status !== "ideal" && melhorJanela && (
						<p className="weather-card-spray-best">
							{melhorJanela.avaliacao.status === "evitar" ? (
								<>
									Nenhuma janela favorável nos próximos dias (menos crítica:{" "}
									<strong>
										{new Date(melhorJanela.item.dt * 1000).toLocaleDateString(
											"pt-BR",
											{ weekday: "short", day: "2-digit" },
										)}
									</strong>
									, índice {melhorJanela.avaliacao.score}/100)
								</>
							) : (
								<>
									Melhor janela prevista:{" "}
									<strong>
										{new Date(melhorJanela.item.dt * 1000).toLocaleDateString(
											"pt-BR",
											{ weekday: "short", day: "2-digit" },
										)}
									</strong>{" "}
									({melhorJanela.avaliacao.titulo.toLowerCase()}, índice{" "}
									{melhorJanela.avaliacao.score}/100)
								</>
							)}
						</p>
					)}

					<div className="weather-card-ai-bar">
						<input
							type="text"
							placeholder="Defensivo (opcional)"
							value={produtoAnalise}
							onChange={(e) => setProdutoAnalise(e.target.value)}
							className={`weather-card-ai-input ${forceWhiteText ? "dark" : "light"}`}
						/>
						<Button
							type="button"
							size="sm"
							onClick={handleAnalisarComIA}
							disabled={iaLoading}
							className="weather-card-ai-btn gap-1.5"
						>
							{iaLoading ? (
								<Loader2 className="h-3.5 w-3.5 animate-spin" />
							) : (
								<Sparkles className="h-3.5 w-3.5" />
							)}
							{iaLoading ? "Analisando..." : "Analisar com IA"}
						</Button>
					</div>

					{iaRecomendacao && (
						<div
							className={`weather-card-ai-result ${forceWhiteText ? "dark" : "light"}`}
						>
							<Sparkles className="h-3.5 w-3.5 shrink-0 mt-0.5 text-emerald-400" />
							<p>{iaRecomendacao}</p>
						</div>
					)}

					{iaErro && (
						<p className="weather-card-ai-error">{iaErro}</p>
					)}
				</div>
			)}

			{previsao.length > 0 && (
				<div className="weather-card-forecast-section">
					<h4
						className={`weather-card-forecast-title ${forceWhiteText ? "dark" : "light"}`}
					>
						PRÓXIMOS DIAS
					</h4>
					<div className="weather-card-forecast-grid">
						{previsao
							.slice(0, 4)
							.map((item: ForecastItem, index: number) => {
								const data = new Date(item.dt * 1000);
								const diaSemana = data.toLocaleDateString(
									"pt-BR",
									{ weekday: "short" },
								);
								return (
									<div
										key={index}
										className={`weather-card-forecast-item ${forceWhiteText ? "dark" : "light"}`}
									>
										<span
											className={`weather-card-forecast-day ${forceWhiteText ? "dark" : "light"}`}
										>
											{diaSemana}
										</span>
										<span
											className={`weather-card-forecast-temp ${forceWhiteText ? "dark" : "light"}`}
										>
											{Math.round(item.main.temp)}°C
										</span>
										<span
											className={`weather-card-forecast-desc ${forceWhiteText ? "dark" : "light"}`}
										>
											{item.weather?.[0]?.description ?? "--"}
										</span>
									</div>
								);
							})}
					</div>
				</div>
			)}
		</div>
	);
}
