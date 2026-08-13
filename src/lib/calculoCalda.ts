export interface InputCalculoCalda {
	areaHa: number; // Área do talhão (ha)
	volumeCaldaHa: number; // Taxa de aplicação (L/ha)
	dosagemHa: number; // Dosagem do produto por hectare (L/ha ou kg/ha)
	capacidadeTanque: number; // Capacidade do tanque do pulverizador (L)
}

export interface ResultadoCalculoCalda {
	volumeTotalCalda: number;
	produtoTotal: number;
	numeroTanques: number;
	produtoPorTanqueCheio: number;
	temTanqueFracionado: boolean;
	volumeUltimoTanque: number;
	produtoUltimoTanque: number;
}

export function calcularCalda(input: InputCalculoCalda): ResultadoCalculoCalda {
	const { areaHa, volumeCaldaHa, dosagemHa, capacidadeTanque } = input;

	if (areaHa <= 0 || volumeCaldaHa <= 0 || capacidadeTanque <= 0) {
		return {
			volumeTotalCalda: 0,
			produtoTotal: 0,
			numeroTanques: 0,
			produtoPorTanqueCheio: 0,
			temTanqueFracionado: false,
			volumeUltimoTanque: 0,
			produtoUltimoTanque: 0,
		};
	}

	const volumeTotalCalda = areaHa * volumeCaldaHa;
	const produtoTotal = areaHa * dosagemHa;
	const numeroTanques = Math.ceil(volumeTotalCalda / capacidadeTanque);

	const produtoPorTanqueCheio =
		(capacidadeTanque / volumeCaldaHa) * dosagemHa;

	const restoVolume = volumeTotalCalda % capacidadeTanque;
	const temTanqueFracionado = restoVolume > 0 && numeroTanques > 1;

	const volumeUltimoTanque = temTanqueFracionado
		? restoVolume
		: capacidadeTanque;
	const produtoUltimoTanque = temTanqueFracionado
		? (restoVolume / volumeCaldaHa) * dosagemHa
		: produtoPorTanqueCheio;

	return {
		volumeTotalCalda,
		produtoTotal,
		numeroTanques,
		produtoPorTanqueCheio,
		temTanqueFracionado,
		volumeUltimoTanque,
		produtoUltimoTanque,
	};
}
