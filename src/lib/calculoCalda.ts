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

    if (areaHa <= 0 || volumePorHectare <= 0 || capacidadeTanque <= 0) {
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
    const numeroTanques = Math.ceil(volumeTotalAgua / capacidadeTanque);

    // Cálculos da receita para o Tanque Cheio
    const produto1PorTanqueCheio = (capacidadeTanque / volumePorHectare) * dosagemProduto1Ha;
    const produto2PorTanqueCheio = (capacidadeTanque / volumePorHectare) * dosagemProduto2Ha;

    // Verificação da "Saideira" (Tanque Fracionado corrigido)
    const restoVolume = volumeTotalAgua % capacidadeTanque;
    const temTanqueFracionado = restoVolume > 0;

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