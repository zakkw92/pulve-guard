import { useState, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
	Mic,
	MicOff,
	Loader2,
	CheckCircle2,
	AlertTriangle,
	XCircle,
	Wind,
	Droplets,
	Thermometer,
	Wand2,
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
			toast.success("Formulário preenchido. Revise os campos e salve.");
		} catch (err: unknown) {
			toast.error(
				(err as Error).message || "Não foi possível interpretar o comando",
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
			toast.error("Seu navegador não suporta ditado por voz. Digite o comando ao lado.");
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

	const statusBadgeStyle =
		climaResumo?.avaliacao.status === "ideal"
			? {
					backgroundColor: "hsl(var(--success) / 0.12)",
					color: "hsl(var(--success))",
				}
			: climaResumo?.avaliacao.status === "atencao"
				? {
						backgroundColor: "hsl(var(--warning) / 0.14)",
						color: "hsl(var(--warning))",
					}
				: {
						backgroundColor: "hsl(var(--destructive) / 0.12)",
						color: "hsl(var(--destructive))",
					};

	return (
		<section
			aria-label="Condições de campo e agendamento rápido"
			className="rounded-xl border border-border bg-card divide-y divide-border"
		>
			{climaResumo && (
				<div className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 text-sm">
					<div className="flex flex-wrap items-center gap-2.5 min-w-0">
						<span
							className="inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-semibold whitespace-nowrap"
							style={statusBadgeStyle}
						>
							{climaResumo.avaliacao.status === "ideal" ? (
								<CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
							) : climaResumo.avaliacao.status === "atencao" ? (
								<AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
							) : (
								<XCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
							)}
							{climaResumo.avaliacao.titulo}
						</span>
						<span className="text-xs text-muted-foreground truncate">
							{climaResumo.avaliacao.motivos[0]}
						</span>
					</div>

					<div className="flex items-center gap-4 text-xs font-data text-foreground whitespace-nowrap">
						<span className="font-sans font-semibold text-muted-foreground">
							{climaResumo.cidade}
						</span>
						<span className="inline-flex items-center gap-1">
							<Thermometer className="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />
							{Math.round(climaResumo.tempC)}°C
						</span>
						<span className="inline-flex items-center gap-1">
							<Wind className="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />
							{Math.round(climaResumo.ventoKmh)} km/h
						</span>
						<span className="inline-flex items-center gap-1">
							<Droplets className="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />
							{Math.round(climaResumo.umidade)}%
						</span>
					</div>
				</div>
			)}

			<form
				onSubmit={handleSubmit}
				className="flex flex-wrap items-center gap-2 px-3 py-2.5"
			>
				<Input
					type="text"
					value={comando}
					onChange={(e) => setComando(e.target.value)}
					placeholder='Agendamento rápido: "Amanhã 06h, 1,5 L/ha Opera na Soja, 150 L calda"'
					disabled={processando}
					aria-label="Descreva ou dite o agendamento da pulverização"
					className="h-9 flex-1 min-w-[200px] bg-background border-input text-sm"
				/>
				<div className="flex items-center gap-2">
					{speechSupported && (
						<Button
							type="button"
							size="sm"
							variant={ouvindo ? "destructive" : "outline"}
							onClick={handleToggleMic}
							disabled={processando}
							title={ouvindo ? "Parar gravação" : "Ditar agendamento"}
							className="h-9 gap-1.5"
						>
							{ouvindo ? (
								<MicOff className="h-4 w-4" aria-hidden="true" />
							) : (
								<Mic className="h-4 w-4" aria-hidden="true" />
							)}
							<span>{ouvindo ? "Ouvindo…" : "Ditar"}</span>
						</Button>
					)}
					<Button
						type="submit"
						size="sm"
						disabled={processando || comando.trim().length < 3}
						className="h-9 gap-1.5"
					>
						{processando ? (
							<Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
						) : (
							<Wand2 className="h-4 w-4" aria-hidden="true" />
						)}
						{processando ? "Lendo…" : "Preencher"}
					</Button>
				</div>
			</form>
		</section>
	);
}
