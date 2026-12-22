import { useState, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
	Mic,
	MicOff,
	Sparkles,
	Loader2,
	CheckCircle2,
	AlertTriangle,
	XCircle,
	Wind,
	Droplets,
} from "lucide-react";
import { api } from "@/services/api";
import type { Cultura, ProdutoEstoque } from "@/lib/db";
import type { AvaliacaoJanela } from "@/lib/janelaPulverizacao";
import { toast } from "sonner";

export interface AgendamentoPrefill {
	culturaId?: string | null;
	data?: string | null;
	horario?: string | null;
	produto?: string | null;
	dosagem?: string | null;
	volumeCalda?: string | null;
	observacao?: string | null;
}

interface Props {
	culturas: Cultura[];
	produtos: ProdutoEstoque[];
	dataReferencia: string;
	climaResumo?: {
		cidade: string;
		tempC: number;
		umidade: number;
		ventoKmh: number;
		avaliacao: AvaliacaoJanela;
	} | null;
	onExtracted: (prefill: AgendamentoPrefill) => void;
}

type SpeechRecognitionInstance = {
	lang: string;
	interimResults: boolean;
	maxAlternatives: number;
	onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
	onerror: (() => void) | null;
	onend: (() => void) | null;
	start: () => void;
	stop: () => void;
};

function getSpeechRecognitionCtor(): (new () => SpeechRecognitionInstance) | null {
	if (typeof window === "undefined") return null;
	const w = window as unknown as {
		SpeechRecognition?: new () => SpeechRecognitionInstance;
		webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
	};
	return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

export function CalendarioIaBar({
	culturas,
	produtos,
	dataReferencia,
	climaResumo,
	onExtracted,
}: Props) {
	const [comando, setComando] = useState("");
	const [ouvindo, setOuvindo] = useState(false);
	const [processando, setProcessando] = useState(false);
	const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);

	const speechSupported = Boolean(getSpeechRecognitionCtor());

	const interpretarTexto = async (textoBruto: string) => {
		const texto = textoBruto.trim();
		if (texto.length < 3) {
			toast.error("Fale ou digite os detalhes da pulverização");
			return;
		}
		setProcessando(true);
		try {
			const parsed = await api.post<AgendamentoPrefill>("/ia/agendar", {
				texto,
				dataReferencia,
				culturas: culturas.map((c) => ({ id: c.id, nome: c.nome })),
				produtos: produtos.map((p) => ({
					id: p.id,
					nome: p.nome,
					unidade: p.unidade,
				})),
			});
			setComando("");
			onExtracted(parsed);
			toast.success("Campos preenchidos pela IA! Confira e clique em Salvar.");
		} catch (err: unknown) {
			toast.error(
				(err as Error).message || "Não foi possível interpretar o comando com IA",
			);
		} finally {
			setProcessando(false);
		}
	};

	const handleToggleMic = () => {
		if (ouvindo) {
			recognitionRef.current?.stop();
			setOuvindo(false);
			return;
		}

		const Ctor = getSpeechRecognitionCtor();
		if (!Ctor) {
			toast.error("Seu navegador não suporta reconhecimento de voz. Digite o comando ao lado.");
			return;
		}

		const recognition = new Ctor();
		recognition.lang = "pt-BR";
		recognition.interimResults = false;
		recognition.maxAlternatives = 1;

		recognition.onresult = (event) => {
			const transcript = event.results?.[0]?.[0]?.transcript?.trim() ?? "";
			setOuvindo(false);
			if (transcript) {
				setComando(transcript);
				void interpretarTexto(transcript);
			}
		};
		recognition.onerror = () => {
			setOuvindo(false);
			toast.error("Não foi possível capturar o áudio. Verifique a permissão do microfone.");
		};
		recognition.onend = () => {
			setOuvindo(false);
		};

		recognitionRef.current = recognition;
		setOuvindo(true);
		recognition.start();
	};

	const handleSubmit = (e: React.FormEvent) => {
		e.preventDefault();
		void interpretarTexto(comando);
	};

	const statusClasses =
		climaResumo?.avaliacao.status === "ideal"
			? "bg-emerald-950/75 border-emerald-500/40 text-emerald-100"
			: climaResumo?.avaliacao.status === "atencao"
				? "bg-amber-950/75 border-amber-500/40 text-amber-100"
				: "bg-red-950/75 border-red-500/40 text-red-100";

	return (
		<div className="space-y-2.5">
			{climaResumo && (
				<div
					className={`flex flex-wrap items-center justify-between gap-2 rounded-xl border px-3.5 py-2 text-xs backdrop-blur-sm ${statusClasses}`}
				>
					<div className="flex items-center gap-2 min-w-0">
						{climaResumo.avaliacao.status === "ideal" ? (
							<CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
						) : climaResumo.avaliacao.status === "atencao" ? (
							<AlertTriangle className="h-4 w-4 text-amber-400 shrink-0" />
						) : (
							<XCircle className="h-4 w-4 text-red-400 shrink-0" />
						)}
						<span className="font-semibold whitespace-nowrap">
							{climaResumo.avaliacao.titulo}
						</span>
						<span className="opacity-80 truncate hidden sm:inline">
							· {climaResumo.avaliacao.motivos[0]}
						</span>
					</div>
					<div className="flex items-center gap-3 font-medium opacity-90 whitespace-nowrap">
						<span>
							{climaResumo.cidade} · {Math.round(climaResumo.tempC)}°C
						</span>
						<span className="inline-flex items-center gap-1">
							<Wind className="h-3.5 w-3.5" />
							{Math.round(climaResumo.ventoKmh)} km/h
						</span>
						<span className="inline-flex items-center gap-1">
							<Droplets className="h-3.5 w-3.5" />
							{Math.round(climaResumo.umidade)}%
						</span>
					</div>
				</div>
			)}

			<form
				onSubmit={handleSubmit}
				className="flex flex-wrap items-center gap-2 rounded-xl border border-white/20 bg-black/35 p-2 backdrop-blur-md"
			>
				<div className="flex items-center gap-1.5 px-1.5 text-xs font-semibold text-emerald-300 whitespace-nowrap">
					<Sparkles className="h-4 w-4 shrink-0" />
					<span className="hidden sm:inline">Agendar com IA</span>
				</div>
				<Input
					type="text"
					value={comando}
					onChange={(e) => setComando(e.target.value)}
					placeholder='Fale ou digite: "Amanhã 06h, 1.5 L/ha Opera na Soja, 150 L calda"'
					disabled={processando}
					className="h-9 flex-1 min-w-[200px] border-white/20 bg-white/10 text-white placeholder:text-white/60 text-xs sm:text-sm"
				/>
				<div className="flex items-center gap-1.5">
					{speechSupported && (
						<Button
							type="button"
							size="sm"
							variant={ouvindo ? "destructive" : "secondary"}
							onClick={handleToggleMic}
							disabled={processando}
							title={ouvindo ? "Parar gravação" : "Falar agendamento"}
							className="h-9 gap-1.5"
						>
							{ouvindo ? (
								<MicOff className="h-4 w-4 animate-pulse" />
							) : (
								<Mic className="h-4 w-4" />
							)}
							<span className="hidden sm:inline">
								{ouvindo ? "Ouvindo..." : "Voz"}
							</span>
						</Button>
					)}
					<Button
						type="submit"
						size="sm"
						disabled={processando || comando.trim().length < 3}
						className="h-9 gap-1.5"
					>
						{processando ? (
							<Loader2 className="h-4 w-4 animate-spin" />
						) : (
							<Sparkles className="h-4 w-4" />
						)}
						{processando ? "Lendo..." : "Preencher"}
					</Button>
				</div>
			</form>
		</div>
	);
}
