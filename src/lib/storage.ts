export interface Cultura {
  id: string;
  nome: string;
  cor: string;
  createdAt: string;
}

export interface Irrigacao {
  id: string;
  culturaId: string;
  data: string; // YYYY-MM-DD
  horario: string; // HH:mm
  produto: string;
  dosagem: string;
  volumeCalda: string;
  observacao: string;
  concluida: boolean;
  createdAt: string;
}

const CULTURAS_KEY = 'agroirriga_culturas';
const IRRIGACOES_KEY = 'agroirriga_irrigacoes';

function generateId(): string {
  return Date.now().toString(36) + Math.random().toString(36).slice(2);
}

// Culturas
export function getCulturas(): Cultura[] {
  const data = localStorage.getItem(CULTURAS_KEY);
  return data ? JSON.parse(data) : [];
}

export function addCultura(nome: string, cor: string): Cultura {
  const culturas = getCulturas();
  const nova: Cultura = { id: generateId(), nome, cor, createdAt: new Date().toISOString() };
  culturas.push(nova);
  localStorage.setItem(CULTURAS_KEY, JSON.stringify(culturas));
  return nova;
}

export function deleteCultura(id: string): void {
  const culturas = getCulturas().filter(c => c.id !== id);
  localStorage.setItem(CULTURAS_KEY, JSON.stringify(culturas));
  // Also delete related irrigacoes
  const irrigacoes = getIrrigacoes().filter(i => i.culturaId !== id);
  localStorage.setItem(IRRIGACOES_KEY, JSON.stringify(irrigacoes));
}

// Irrigações
export function getIrrigacoes(): Irrigacao[] {
  const data = localStorage.getItem(IRRIGACOES_KEY);
  return data ? JSON.parse(data) : [];
}

export function getIrrigacoesByDate(data: string): Irrigacao[] {
  return getIrrigacoes().filter(i => i.data === data);
}

export function addIrrigacao(
  culturaId: string, data: string, horario: string,
  produto: string, dosagem: string, volumeCalda: string, observacao: string
): Irrigacao {
  const irrigacoes = getIrrigacoes();
  const nova: Irrigacao = {
    id: generateId(),
    culturaId, data, horario,
    produto, dosagem, volumeCalda,
    observacao,
    concluida: false,
    createdAt: new Date().toISOString(),
  };
  irrigacoes.push(nova);
  localStorage.setItem(IRRIGACOES_KEY, JSON.stringify(irrigacoes));
  return nova;
}

export function toggleIrrigacao(id: string): void {
  const irrigacoes = getIrrigacoes();
  const idx = irrigacoes.findIndex(i => i.id === id);
  if (idx >= 0) {
    irrigacoes[idx].concluida = !irrigacoes[idx].concluida;
    localStorage.setItem(IRRIGACOES_KEY, JSON.stringify(irrigacoes));
  }
}

export function deleteIrrigacao(id: string): void {
  const irrigacoes = getIrrigacoes().filter(i => i.id !== id);
  localStorage.setItem(IRRIGACOES_KEY, JSON.stringify(irrigacoes));
}
