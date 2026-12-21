export interface InputCalculoCalda {
    areaHa: number; // Área do talhão (ha)
    volumePorHectare: number; // Volume de aplicação (L/ha) - Substituiu a "taxa de calda"
    dosagemProduto1Ha: number; // Dosagem do produto 1 (L/ha ou kg/ha)
    dosagemProduto2Ha?: number; // Dosagem do produto 2 (L/ha ou kg/ha) - Opcional
    capacidadeTanque: number; // Capacidade do tanque (L)
}

export interface ResultadoCalculoCalda {
    volumeTotalAgua: number;
    produto1Total: number;
    produto2Total: number;
    numeroTanques: number;
    produto1PorTanqueCheio: number;
    produto2PorTanqueCheio: number;
    temTanqueFracionado: boolean;
    volumeUltimoTanque: number;
    produto1UltimoTanque: number;
    produto2UltimoTanque: number;
}

export function calcularCalda(input: InputCalculoCalda): ResultadoCalculoCalda {
    const { 
        areaHa, 
        volumePorHectare, 
        dosagemProduto1Ha, 
        dosagemProduto2Ha = 0, 
        capacidadeTanque 
    } = input;

    if (
        !Number.isFinite(areaHa) ||
        !Number.isFinite(volumePorHectare) ||
        !Number.isFinite(capacidadeTanque) ||
        !Number.isFinite(dosagemProduto1Ha) ||
        !Number.isFinite(dosagemProduto2Ha) ||
        areaHa <= 0 ||
        volumePorHectare <= 0 ||
        capacidadeTanque <= 0 ||
        dosagemProduto1Ha < 0 ||
        dosagemProduto2Ha < 0
    ) {
        return {
            volumeTotalAgua: 0,
            produto1Total: 0,
            produto2Total: 0,
            numeroTanques: 0,
            produto1PorTanqueCheio: 0,
            produto2PorTanqueCheio: 0,
            temTanqueFracionado: false,
            volumeUltimoTanque: 0,
            produto1UltimoTanque: 0,
            produto2UltimoTanque: 0,
        };
    }

    // Cálculos dos Totais
    const volumeTotalAgua = areaHa * volumePorHectare;
    const produto1Total = areaHa * dosagemProduto1Ha;
    const produto2Total = areaHa * dosagemProduto2Ha;

    // Evita tanque fracionado fantasma por imprecisão de ponto flutuante (ex: 1.1 * 100 / 110)
    const EPSILON = 1e-9;
    const tanquesExatos = volumeTotalAgua / capacidadeTanque;
    const inteiroMaisProximo = Math.round(tanquesExatos);
    const ehMultiploExato = Math.abs(tanquesExatos - inteiroMaisProximo) < EPSILON;

    const numeroTanques = ehMultiploExato ? inteiroMaisProximo : Math.ceil(tanquesExatos);

    // Cálculos da receita para o Tanque Cheio
    const produto1PorTanqueCheio = (capacidadeTanque / volumePorHectare) * dosagemProduto1Ha;
    const produto2PorTanqueCheio = (capacidadeTanque / volumePorHectare) * dosagemProduto2Ha;

    // Verificação da "Saideira" (Tanque Fracionado corrigido)
    const restoVolume = ehMultiploExato ? 0 : volumeTotalAgua % capacidadeTanque;
    const temTanqueFracionado = restoVolume > EPSILON;

    const volumeUltimoTanque = temTanqueFracionado 
        ? restoVolume 
        : capacidadeTanque;
        
    const produto1UltimoTanque = temTanqueFracionado 
        ? (restoVolume / volumePorHectare) * dosagemProduto1Ha 
        : produto1PorTanqueCheio;

    const produto2UltimoTanque = temTanqueFracionado 
        ? (restoVolume / volumePorHectare) * dosagemProduto2Ha 
        : produto2PorTanqueCheio;

    return {
        volumeTotalAgua,
        produto1Total,
        produto2Total,
        numeroTanques,
        produto1PorTanqueCheio,
        produto2PorTanqueCheio,
        temTanqueFracionado,
        volumeUltimoTanque,
        produto1UltimoTanque,
        produto2UltimoTanque,
    };
}