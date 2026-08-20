import { useWeather } from "@/hooks/useWeather";
import { CloudRain, Thermometer, Wind, Droplets, Sun, Cloud, Loader2 } from "lucide-react";

export function WeatherCard() {
    // Você pode trocar 'Passo Fundo' pela cidade principal da fazenda de vocês
    const { climaAtual, previsao, loading, error } = useWeather('Passo Fundo');

    if (loading) {
        return (
            <div className="rounded-2xl border bg-card p-6 flex items-center justify-center min-h-[160px]">
                <Loader2 className="h-6 w-6 animate-spin text-primary" />
                <span className="ml-2 text-sm text-muted-foreground">Carregando clima da região...</span>
            </div>
        );
    }

    if (error) {
        return (
            <div className="rounded-2xl border border-destructive/50 bg-destructive/10 p-6 text-sm text-destructive">
                <p>Não foi possível carregar a previsão do tempo: {error}</p>
            </div>
        );
    }

    return (
        <div className="rounded-2xl border bg-card p-6 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
                <div>
                    <h3 className="text-lg font-semibold text-foreground flex items-center gap-2">
                        <Sun className="h-5 w-5 text-amber-500" />
                        Condições Climáticas
                    </h3>
                    <p className="text-xs text-muted-foreground">
                        Previsão em tempo real para <span className="font-medium text-foreground">{climaAtual?.name}</span>
                    </p>
                </div>
                {climaAtual?.main?.temp && (
                    <div className="text-right">
                        <span className="text-3xl font-bold text-primary">
                            {Math.round(climaAtual.main.temp)}°C
                        </span>
                        <p className="text-xs capitalize text-muted-foreground">
                            {climaAtual.weather?.[0]?.description}
                        </p>
                    </div>
                )}
            </div>

            {/* Informações detalhadas do momento */}
            <div className="grid grid-cols-3 gap-3 pt-2 border-t">
                <div className="flex items-center gap-2 bg-muted/40 p-2.5 rounded-xl">
                    <Droplets className="h-4 w-4 text-blue-500" />
                    <div>
                        <span className="text-[10px] text-muted-foreground block">Umidade</span>
                        <strong className="text-xs text-foreground">{climaAtual?.main?.humidity}%</strong>
                    </div>
                </div>

                <div className="flex items-center gap-2 bg-muted/40 p-2.5 rounded-xl">
                    <Wind className="h-4 w-4 text-teal-500" />
                    <div>
                        <span className="text-[10px] text-muted-foreground block">Vento</span>
                        <strong className="text-xs text-foreground">{climaAtual?.wind?.speed} m/s</strong>
                    </div>
                </div>

                <div className="flex items-center gap-2 bg-muted/40 p-2.5 rounded-xl">
                    <CloudRain className="h-4 w-4 text-indigo-500" />
                    <div>
                        <span className="text-[10px] text-muted-foreground block">Sensação</span>
                        <strong className="text-xs text-foreground">{Math.round(climaAtual?.main?.feels_like)}°C</strong>
                    </div>
                </div>
            </div>

            {/* Próximos Dias */}
            {previsao.length > 0 && (
                <div className="pt-2">
                    <h4 className="text-xs font-semibold text-muted-foreground mb-2">PRÓXIMOS DIAS</h4>
                    <div className="grid grid-cols-4 gap-2 text-center">
                        {previsao.slice(0, 4.0).map((item: any, index: number) => {
                            const data = new Date(item.dt * 1000);
                            const diaSemana = data.toLocaleDateString('pt-BR', { weekday: 'short' });
                            return (
                                <div key={index} className="bg-muted/30 p-2 rounded-xl border flex flex-col items-center">
                                    <span className="text-[11px] font-medium text-muted-foreground uppercase">{diaSemana}</span>
                                    <span className="text-sm font-bold text-foreground my-1">{Math.round(item.main.temp)}°C</span>
                                    <span className="text-[10px] text-muted-foreground truncate w-full capitalize">{item.weather[0].description}</span>
                                </div>
                            );
                        })}
                    </div>
                </div>
            )}
        </div>
    );
}