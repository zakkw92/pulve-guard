import { useWeather } from "@/hooks/useWeather";
import { ForecastItem } from "@/types/forecast-item.types";
import { CloudRain, Wind, Droplets, Sun, Loader2 } from "lucide-react";
import { useState } from "react";
import "@/styles/WeatherCard.css";

export function WeatherCard() {
	// usamos o setCidade retornado pelo hook para disparar o fetch
	const [inputCidade, setInputCidade] = useState("Campinas");
	const { climaAtual, previsao, loading, error, setCidade } = useWeather("Campinas");

	const handleRefreshCard = () => {
		const nova = inputCidade?.trim();
		if (nova) setCidade(nova);
	};

	const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
		if (e.key === "Enter") {
			e.preventDefault();
			handleRefreshCard();
		}
	};

	if (loading) {
		return (
			<div className="weather-card weather-card--loading">
				<Loader2 className="weather-card__loading-spinner" />
				<span className="weather-card__loading-text">
					Carregando clima da região...
				</span>
			</div>
		);
	}

	return (
		<div className="weather-card">
			<div className="weather-card__header">
				<div className="weather-card__info">
					<h3 className="weather-card__title">
						<Sun className="weather-card__title-icon" />
						Condições Climáticas
					</h3>
					<p className="weather-card__subtitle">
						Previsão em tempo real para{" "}
						<span className="font-medium">
							{climaAtual?.name}
						</span>
					</p>
					<div className="weather-card__city-section">
						<label className="weather-card__city-label">
							Mudar Cidade
						</label>
						<div className="weather-card__city-input-group">
							<input
								type="text"
								placeholder="Digite o nome da cidade"
								value={inputCidade}
								onChange={(e) => setInputCidade(e.target.value)}
								onKeyDown={handleKeyDown}
								className="weather-card__input"
								aria-label="Nome da cidade"
							/>
							<button
								onClick={handleRefreshCard}
								className="weather-card__btn-update"
								aria-label="Atualizar cidade"
							>
								Atualizar
							</button>
						</div>
						{error && (
							<p className="weather-card__city-error">
								Cidade não encontrada. Verifique e escreva o nome correto da cidade.
							</p>
						)}
					</div>
				</div>
				{climaAtual?.main?.temp && (
					<div className="weather-card__temp-display">
						<span className="weather-card__temp">
							{Math.round(climaAtual.main.temp)}°C
						</span>
						<p className="weather-card__condition">
							{climaAtual.weather?.[0]?.description}
						</p>
					</div>
				)}
			</div>

			{/* Informações detalhadas do momento */}
			<div className="weather-card__details">
				<div className="weather-card__detail-item">
					<Droplets className="weather-card__detail-icon weather-card__detail-icon--humidity" />
					<div className="weather-card__detail-content">
						<span className="weather-card__detail-label">
							Umidade
						</span>
						<strong className="weather-card__detail-value">
							{climaAtual?.main?.humidity}%
						</strong>
					</div>
				</div>

				<div className="weather-card__detail-item">
					<Wind className="weather-card__detail-icon weather-card__detail-icon--wind" />
					<div className="weather-card__detail-content">
						<span className="weather-card__detail-label">
							Vento
						</span>
						<strong className="weather-card__detail-value">
							{climaAtual?.wind?.speed} m/s
						</strong>
					</div>
				</div>

				<div className="weather-card__detail-item">
					<CloudRain className="weather-card__detail-icon weather-card__detail-icon--feels" />
					<div className="weather-card__detail-content">
						<span className="weather-card__detail-label">
							Sensação
						</span>
						<strong className="weather-card__detail-value">
							{Math.round(climaAtual?.main?.feels_like ?? 0)}°C
						</strong>
					</div>
				</div>
			</div>

			{/* Próximos Dias */}
			{previsao.length > 0 && (
				<div className="weather-card__forecast">
					<h4 className="weather-card__forecast-title">
						Próximos Dias
					</h4>
					<div className="weather-card__forecast-grid">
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
										className="weather-card__forecast-item"
									>
										<span className="weather-card__forecast-day">
											{diaSemana}
										</span>
										<span className="weather-card__forecast-temp">
											{Math.round(item.main.temp)}°C
										</span>
										<span className="weather-card__forecast-description">
											{item.weather[0].description}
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
