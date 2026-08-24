import { useState } from "react";
import { useWeather } from "@/hooks/useWeather";
import { CloudRain, Wind, Droplets, Sun, Loader2, Navigation, MapPin, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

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
    } = useWeather('Passo Fundo');

    const [buscaCidade, setBuscaCidade] = useState("");
    const [mostrarBusca, setMostrarBusca] = useState(false);

    const handleSearchSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (buscaCidade.trim()) {
            alterarCidade(buscaCidade.trim());
            setMostrarBusca(false);
            setBuscaCidade("");
        }
    };

    const textColorClass = forceWhiteText ? "text-white" : "text-foreground";
    const mutedColorClass = forceWhiteText ? "text-zinc-300" : "text-muted-foreground";

    if (loading || carregandoGps) {
        return (
            <div className={`rounded-2xl border ${forceWhiteText ? "bg-zinc-900 border-zinc-800 text-white" : "bg-card"} p-6 flex flex-col items-center justify-center min-h-[160px] space-y-2`}>
                <Loader2 className={`h-6 w-6 animate-spin ${forceWhiteText ? "text-white" : "text-primary"}`} />
                <span className={`text-sm ${mutedColorClass}`}>
                    {carregandoGps ? "Obtendo sua localização GPS..." : "Carregando clima em tempo real..."}
                </span>
            </div>
        );
    }

    if (error) {
        return (
            <div className="rounded-2xl border border-destructive/50 bg-destructive/10 p-6 text-sm text-destructive space-y-3">
                <p>Não foi possível carregar a previsão do tempo: {error}</p>
                <Button variant="outline" size="sm" onClick={obterLocalizacaoGPS} className="gap-2">
                    <Navigation className="h-3.5 w-3.5" />
                    Tentar minha localização novamente
                </Button>
            </div>
        );
    }

    return (
        <div className={`rounded-2xl border ${forceWhiteText ? "bg-zinc-900 border-zinc-800 text-white" : "bg-card shadow-sm"} p-6 space-y-4`}>
            <div className="flex items-start justify-between gap-2">
                <div className="space-y-1">
                    <h3 className={`text-lg font-semibold ${textColorClass} flex items-center gap-2`}>
                        <Sun className="h-5 w-5 text-amber-400" />
                        Condições Climáticas
                    </h3>
                    <div className="flex items-center gap-1.5 flex-wrap">
                        <span className={`text-xs ${mutedColorClass} flex items-center gap-1`}>
                            {isGps ? (
                                <span className="inline-flex items-center gap-1 text-emerald-400 font-medium bg-emerald-500/20 px-2 py-0.5 rounded-full text-[11px]">
                                    <Navigation className="h-3 w-3 fill-emerald-400" />
                                    GPS Ativo
                                </span>
                            ) : (
                                <span className={`inline-flex items-center gap-1 ${forceWhiteText ? "bg-zinc-800 text-zinc-300" : "bg-muted text-muted-foreground"} px-2 py-0.5 rounded-full text-[11px]`}>
                                    <MapPin className="h-3 w-3" />
                                    Cidade
                                </span>
                            )}
                            <strong className={`${textColorClass} font-semibold ml-0.5`}>{climaAtual?.name}</strong>
                        </span>
                        
                        <button
                            onClick={obterLocalizacaoGPS}
                            title="Usar minha localização GPS atual"
                            className={`text-xs ${forceWhiteText ? "text-emerald-400 hover:text-emerald-300" : "text-primary"} hover:underline font-medium inline-flex items-center gap-1 ml-1`}
                        >
                            <Navigation className="h-3 w-3" />
                            GPS
                        </button>
                        <span className={forceWhiteText ? "text-zinc-600" : "text-muted-foreground/40"}>•</span>
                        <button
                            onClick={() => setMostrarBusca(!mostrarBusca)}
                            className={`text-xs ${mutedColorClass} hover:${textColorClass} font-medium inline-flex items-center gap-1`}
                        >
                            <Search className="h-3 w-3" />
                            Mudar cidade
                        </button>
                    </div>
                </div>

                {climaAtual?.main?.temp !== undefined && (
                    <div className="text-right shrink-0">
                        <span className={`text-3xl font-bold ${forceWhiteText ? "text-white" : "text-primary"}`}>
                            {Math.round(climaAtual.main.temp)}°C
                        </span>
                        <p className={`text-xs capitalize ${mutedColorClass}`}>
                            {climaAtual.weather?.[0]?.description}
                        </p>
                    </div>
                )}
            </div>

            {/* Input para trocar cidade */}
            {mostrarBusca && (
                <form onSubmit={handleSearchSubmit} className="flex gap-2 pt-1">
                    <Input
                        type="text"
                        placeholder="Digite o nome da cidade..."
                        value={buscaCidade}
                        onChange={(e) => setBuscaCidade(e.target.value)}
                        className={`h-8 text-xs ${forceWhiteText ? "bg-zinc-800 border-zinc-700 text-white placeholder:text-zinc-400" : ""}`}
                        autoFocus
                    />
                    <Button type="submit" size="sm" className="h-8 text-xs">
                        Buscar
                    </Button>
                </form>
            )}

            {/* Informações detalhadas do momento */}
            <div className={`grid grid-cols-3 gap-3 pt-2 border-t ${forceWhiteText ? "border-zinc-800" : ""}`}>
                <div className={`flex items-center gap-2 ${forceWhiteText ? "bg-zinc-800/80" : "bg-muted/40"} p-2.5 rounded-xl`}>
                    <Droplets className="h-4 w-4 text-blue-400 shrink-0" />
                    <div>
                        <span className={`text-[10px] ${mutedColorClass} block`}>Umidade</span>
                        <strong className={`text-xs ${textColorClass}`}>{climaAtual?.main?.humidity}%</strong>
                    </div>
                </div>

                <div className={`flex items-center gap-2 ${forceWhiteText ? "bg-zinc-800/80" : "bg-muted/40"} p-2.5 rounded-xl`}>
                    <Wind className="h-4 w-4 text-teal-400 shrink-0" />
                    <div>
                        <span className={`text-[10px] ${mutedColorClass} block`}>Vento</span>
                        <strong className={`text-xs ${textColorClass}`}>{climaAtual?.wind?.speed} m/s</strong>
                    </div>
                </div>

                <div className={`flex items-center gap-2 ${forceWhiteText ? "bg-zinc-800/80" : "bg-muted/40"} p-2.5 rounded-xl`}>
                    <CloudRain className="h-4 w-4 text-indigo-400 shrink-0" />
                    <div>
                        <span className={`text-[10px] ${mutedColorClass} block`}>Sensação</span>
                        <strong className={`text-xs ${textColorClass}`}>{Math.round(climaAtual?.main?.feels_like)}°C</strong>
                    </div>
                </div>
            </div>

            {/* Próximos Dias */}
            {previsao.length > 0 && (
                <div className="pt-2">
                    <h4 className={`text-xs font-semibold ${mutedColorClass} mb-2`}>PRÓXIMOS DIAS</h4>
                    <div className="grid grid-cols-4 gap-2 text-center">
                        {previsao.slice(0, 4).map((item: any, index: number) => {
                            const data = new Date(item.dt * 1000);
                            const diaSemana = data.toLocaleDateString('pt-BR', { weekday: 'short' });
                            return (
                                <div key={index} className={`${forceWhiteText ? "bg-zinc-800/60 border-zinc-700/60 text-white" : "bg-muted/30 border"} p-2 rounded-xl flex flex-col items-center`}>
                                    <span className={`text-[11px] font-medium ${mutedColorClass} uppercase`}>{diaSemana}</span>
                                    <span className={`text-sm font-bold ${textColorClass} my-1`}>{Math.round(item.main.temp)}°C</span>
                                    <span className={`text-[10px] ${mutedColorClass} truncate w-full capitalize`}>{item.weather[0].description}</span>
                                </div>
                            );
                        })}
                    </div>
                </div>
            )}
        </div>
    );
}
