# 🧮 Nova Feature: Calculadora de Tanque e Volume de Calda (PulveGuard)

## 📌 Visão Geral
Esta atualização introduz a **Calculadora de Tanque e Volume de Calda**, uma ferramenta agronômica voltada para auxiliar o produtor e operador de máquina no planejamento e dosagem exata de defensivos agrícolas.

A calculadora resolve o desafio do fracionamento de caldas em campo, calculando automaticamente:
1. **Volume Total de Calda (L):** $Área (ha) \times Taxa (L/ha)$
2. **Quantidade Total de Defensivo (L ou kg):** $Área (ha) \times Dosagem (L/ha)$
3. **Abastecimentos Necessários (Tanques):** Número de tanques cheios + volumetria do último tanque parcial.

 Os valores calculados podem ser aplicados diretamente nos campos de agendamento com 1 clique.

---

## 📂 Arquivos Modificados e Criados

| Arquivo | Tipo | Descrição |
| :--- | :---: | :--- |
| `src/lib/calculoCalda.ts` | 🟢 Criado | Lógica agronômica pura para o cálculo de calda e tanques. |
| `src/components/CalculadoraCaldaDialog.tsx` | 🟢 Criado | Componente modal interativo da calculadora com cálculo em tempo real. |
| `src/components/NovaIrrigacaoDialog.tsx` | 🟡 Alterado | Integração do botão e preenchimento automático no agendamento. |

---

## 🛠️ Detalhamento Técnico das Implementações

### 1. Lógica Agronômica — `src/lib/calculoCalda.ts`
Função pura em TypeScript responsável pelos cálculos de fracionamento de tanques e proporções do produto.

```typescript
export interface InputCalculoCalda {
  areaHa: number;           // Área do talhão (ha)
  volumeCaldaHa: number;    // Taxa de aplicação (L/ha)
  dosagemHa: number;        // Dosagem do produto por hectare (L/ha ou kg/ha)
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

  const produtoPorTanqueCheio = (capacidadeTanque / volumeCaldaHa) * dosagemHa;

  const restoVolume = volumeTotalCalda % capacidadeTanque;
  const temTanqueFracionado = restoVolume > 0 && numeroTanques > 1;

  const volumeUltimoTanque = temTanqueFracionado ? restoVolume : capacidadeTanque;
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