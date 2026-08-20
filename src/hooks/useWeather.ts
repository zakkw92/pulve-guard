import { useState, useEffect } from 'react';


const API_KEY = 'S3869394d9d18ff0e6f8138e4eb909ae3'; 

export function useWeather(cidadePadrao: string = 'Passo Fundo') {
    const [cidade, setCidade] = useState<string>(cidadePadrao);
    const [climaAtual, setClimaAtual] = useState<any>(null);
    const [previsao, setPrevisao] = useState<any[]>([]);
    const [loading, setLoading] = useState<boolean>(true);
    const [error, setError] = useState<string>('');

    useEffect(() => {
        if (!cidade) return;

        const fetchClima = async () => {
            setLoading(true);
            setError('');

            try {
                // 1. Busca o clima atual da cidade
                const resAtual = await fetch(
                    `https://api.openweathermap.org/data/2.5/weather?q=${cidade},BR&appid=${API_KEY}&units=metric&lang=pt_br`
                );
                const dataAtual = await resAtual.json();

                if (!resAtual.ok) {
                    throw new Error(dataAtual.message || 'Cidade não encontrada');
                }

                setClimaAtual(dataAtual);

                // 2. Busca a previsão para os próximos dias (Forecast)
                const resPrevisao = await fetch(
                    `https://api.openweathermap.org/data/2.5/forecast?q=${cidade},BR&appid=${API_KEY}&units=metric&lang=pt_br`
                );
                const dataPrevisao = await resPrevisao.json();

                if (resPrevisao.ok) {
                    // O OpenWeather retorna previsões de 3 em 3 horas. 
                    // Pegamos uma amostra por dia (ex: a cada 24h) para os próximos dias
                    const dadosDiarios = dataPrevisao.list.filter((_: any, index: number) => index % 8 === 0);
                    setPrevisao(dadosDiarios);
                }

            } catch (err: any) {
                setError(err.message || 'Erro ao buscar dados do clima');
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
        setCidade // Permite alterar a cidade dinamicamente se você criar um campo de busca depois
    };
}