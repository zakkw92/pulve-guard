export interface InputCalculoCalda {
    areaHa: number; // Área do talhão (ha)
    volumePorHectare: number; // Volume de aplicação (L/ha)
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

export interface ItemMisturaInput {
    nome: string;
    dosagemHa: number;
    unidade?: string;
    coberturaPct?: number; // 1..100 (padrão 100%)
}

export interface ItemMisturaResultado {
    nome: string;
    dosagemHa: number;
    unidade: string;
    coberturaPct: number;
    areaEfetivaHa: number;
    total: number;
    porTanqueCheio: number;
    ultimoTanque: number;
}

export interface InputCalculoMistura {
    areaHa: number;
    volumePorHectare: number;
    capacidadeTanque: number;
    produtos: ItemMisturaInput[];
}

export interface ResultadoCalculoMistura {
    volumeTotalAgua: number;
    numeroTanques: number;
    temTanqueFracionado: boolean;
    volumeUltimoTanque: number;
    produtos: ItemMisturaResultado[];
}

const EPSILON = 1e-9;

export function calcularCaldaMistura(
    input: InputCalculoMistura,
): ResultadoCalculoMistura {
    const { areaHa, volumePorHectare, capacidadeTanque, produtos } = input;

    const hasInvalidItem = produtos.some((p) => {
        const cob = p.coberturaPct ?? 100;
        return (
            !Number.isFinite(p.dosagemHa) ||
            p.dosagemHa < 0 ||
            !Number.isFinite(cob) ||
            cob < 0 ||
            cob > 100
        );
    });

    if (
        !Number.isFinite(areaHa) ||
        !Number.isFinite(volumePorHectare) ||
        !Number.isFinite(capacidadeTanque) ||
        areaHa <= 0 ||
        volumePorHectare <= 0 ||
        capacidadeTanque <= 0 ||
        hasInvalidItem
    ) {
        return {
            volumeTotalAgua: 0,
            numeroTanques: 0,
            temTanqueFracionado: false,
            volumeUltimoTanque: 0,
            produtos: [],
        };
    }

    const volumeTotalAgua = areaHa * volumePorHectare;
    const tanquesExatos = volumeTotalAgua / capacidadeTanque;
    const inteiroMaisProximo = Math.round(tanquesExatos);
    const ehMultiploExato = Math.abs(tanquesExatos - inteiroMaisProximo) < EPSILON;

    const numeroTanques = ehMultiploExato
        ? inteiroMaisProximo
        : Math.ceil(tanquesExatos);

    const restoVolume = ehMultiploExato ? 0 : volumeTotalAgua % capacidadeTanque;
    const temTanqueFracionado = restoVolume > EPSILON;
    const volumeUltimoTanque = temTanqueFracionado
        ? restoVolume
        : capacidadeTanque;

    const haPorTanqueCheio = capacidadeTanque / volumePorHectare;
    const haUltimoTanque = volumeUltimoTanque / volumePorHectare;

    const resultadosProdutos: ItemMisturaResultado[] = produtos.map((p, idx) => {
        const coberturaPct = p.coberturaPct ?? 100;
        const areaEfetivaHa = areaHa * (coberturaPct / 100);
        const total = areaEfetivaHa * p.dosagemHa;
        // Dose cheia por tanque mantém a concentração correta da calda nas áreas que recebem o produto
        const porTanqueCheio = haPorTanqueCheio * p.dosagemHa;
        const ultimoTanque = temTanqueFracionado
            ? haUltimoTanque * p.dosagemHa
            : porTanqueCheio;

        return {
            nome: p.nome.trim() || `Produto ${idx + 1}`,
            dosagemHa: p.dosagemHa,
            unidade: p.unidade?.trim() || "L",
            coberturaPct,
            areaEfetivaHa,
            total,
            porTanqueCheio,
            ultimoTanque,
        };
    });

    return {
        volumeTotalAgua,
        numeroTanques,
        temTanqueFracionado,
        volumeUltimoTanque,
        produtos: resultadosProdutos,
    };
}

export function calcularCalda(input: InputCalculoCalda): ResultadoCalculoCalda {
    const {
        areaHa,
        volumePorHectare,
        dosagemProduto1Ha,
        dosagemProduto2Ha = 0,
        capacidadeTanque,
    } = input;

    const mix = calcularCaldaMistura({
        areaHa,
        volumePorHectare,
        capacidadeTanque,
        produtos: [
            { nome: "Produto 1", dosagemHa: dosagemProduto1Ha },
            { nome: "Produto 2", dosagemHa: dosagemProduto2Ha },
        ],
    });

    if (mix.numeroTanques === 0) {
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

    const [p1, p2] = mix.produtos;
    return {
        volumeTotalAgua: mix.volumeTotalAgua,
        produto1Total: p1.total,
        produto2Total: p2.total,
        numeroTanques: mix.numeroTanques,
        produto1PorTanqueCheio: p1.porTanqueCheio,
        produto2PorTanqueCheio: p2.porTanqueCheio,
        temTanqueFracionado: mix.temTanqueFracionado,
        volumeUltimoTanque: mix.volumeUltimoTanque,
        produto1UltimoTanque: p1.ultimoTanque,
        produto2UltimoTanque: p2.ultimoTanque,
    };
}
