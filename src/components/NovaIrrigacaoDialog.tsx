import { useState, useEffect } from "react";
import {
	Dialog,
	DialogContent,
	DialogHeader,
	DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select";
import { getCulturas, addPulverizacao, type Cultura } from "@/lib/db";
import { Leaf, Calculator } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";

// Import da Calculadora
import { CalculadoraCaldaDialog } from "@/components/CalculadoraCaldaDialog";

import "../styles/components/NovaIrrigacaoDialog.css";

interface Props {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	defaultDate: string;
	onSaved: () => void;
}

const PRODUTOS = [
	"Fungicida",
	"Herbicida",
	"Inseticida",
	"Acaricida",
	"Adjuvante",
	"Fertilizante foliar",
	"Outro",
];

export function NovaIrrigacaoDialog({
	open,
	onOpenChange,
	defaultDate,
	onSaved,
}: Props) {
	const [culturaId, setCulturaId] = useState("");
	const [horario, setHorario] = useState("06:00");
	const [produto, setProduto] = useState("");
	const [dosagem, setDosagem] = useState("");
	const [volumeCalda, setVolumeCalda] = useState("");
	const [observacao, setObservacao] = useState("");
	const [culturas, setCulturas] = useState<Cultura[]>([]);
	const [saving, setSaving] = useState(false);
	const [loadingCulturas, setLoadingCulturas] = useState(false);

	// Estado para controlar a abertura da Calculadora
	const [calcOpen, setCalcOpen] = useState(false);

	const navigate = useNavigate();

	useEffect(() => {
		if (open) {
			setLoadingCulturas(true);
			getCulturas()
				.then(setCulturas)
				.catch((e) => {
					console.error(e);
					toast.error("Erro ao carregar culturas");
				})
				.finally(() => setLoadingCulturas(false));
		}
	}, [open]);

	// Aplica os resultados da calculadora aos inputs
	const handleApplyCalcResults = (results: {
		volumeCalda: string;
		dosagem: string;
	}) => {
		setVolumeCalda(results.volumeCalda);
		setDosagem(results.dosagem);
		toast.success("Valores da calculadora aplicados!");
	};

	const handleSave = async () => {
		if (!culturaId) {
			toast.error("Selecione uma cultura");
			return;
		}
		if (!produto.trim()) {
			toast.error("Informe o tipo de produto");
			return;
		}
		setSaving(true);
		try {
			await addPulverizacao(
				culturaId,
				defaultDate,
				horario,
				produto.trim(),
				dosagem.trim(),
				volumeCalda.trim(),
				observacao.trim(),
			);
			toast.success("Pulverização agendada!");
			setCulturaId("");
			setHorario("06:00");
			setProduto("");
			setDosagem("");
			setVolumeCalda("");
			setObservacao("");
			onOpenChange(false);
			onSaved();
		} catch {
			toast.error("Erro ao salvar");
		} finally {
			setSaving(false);
		}
	};

	const handleGoToCulturas = () => {
		onOpenChange(false);
		navigate("/culturas");
	};

	return (
		<>
			<Dialog open={open} onOpenChange={onOpenChange}>
				<DialogContent className="dialog-content">
					<DialogHeader>
						<DialogTitle>Agendar Pulverização</DialogTitle>
					</DialogHeader>

					<div className="dialog-form">
						{/* Cultura */}
						<div className="dialog-section">
							<p className="dialog-section__title">Cultura</p>
							{loadingCulturas ? (
								<div className="dialog-loading">
									<div className="dialog-loading__spinner" />
									Carregando culturas...
								</div>
							) : culturas.length === 0 ? (
								<div className="dialog-empty-culturas">
									<Leaf className="dialog-empty-culturas__icon" />
									<div>
										<p className="dialog-empty-culturas__title">
											Nenhuma cultura cadastrada
										</p>
										<p className="dialog-empty-culturas__sub">
											Você precisa cadastrar uma cultura
											antes de agendar uma pulverização.
										</p>
									</div>
									<button
										onClick={handleGoToCulturas}
										className="dialog-empty-culturas__link"
									>
										Ir para Culturas →
									</button>
								</div>
							) : (
								<Select
									value={culturaId}
									onValueChange={setCulturaId}
								>
									<SelectTrigger>
										<SelectValue placeholder="Selecione a cultura" />
									</SelectTrigger>
									<SelectContent>
										{culturas.map((c) => (
											<SelectItem key={c.id} value={c.id}>
												<div className="dialog-cultura-option">
													<div
														className="dialog-cultura-option__dot"
														style={{
															backgroundColor:
																c.cor,
														}}
													/>
													{c.nome}
												</div>
											</SelectItem>
										))}
									</SelectContent>
								</Select>
							)}
						</div>

						{/* Produto e dosagem + Botão da Calculadora */}
						<div className="dialog-section">
							<div className="flex items-center justify-between mb-2">
								<p
									className="dialog-section__title"
									style={{ margin: 0 }}
								>
									Produto & Dosagem
								</p>
								<Button
									type="button"
									variant="outline"
									size="sm"
									className="h-7 text-xs gap-1.5 text-primary border-primary/30 hover:bg-primary/10"
									onClick={() => setCalcOpen(true)}
								>
									<Calculator className="h-3.5 w-3.5" />
									Calcular Calda
								</Button>
							</div>

							<div className="dialog-section__fields">
								<div>
									<Label>Tipo de Produto</Label>
									<Select
										value={produto}
										onValueChange={setProduto}
									>
										<SelectTrigger>
											<SelectValue placeholder="Selecione o produto" />
										</SelectTrigger>
										<SelectContent>
											{PRODUTOS.map((p) => (
												<SelectItem key={p} value={p}>
													{p}
												</SelectItem>
											))}
										</SelectContent>
									</Select>
								</div>
								<div className="dialog-grid-2">
									<div>
										<Label>Dosagem (L/ha ou g/ha)</Label>
										<Input
											placeholder="Ex: 2,5 L/ha"
											value={dosagem}
											onChange={(e) =>
												setDosagem(e.target.value)
											}
											maxLength={50}
										/>
									</div>
									<div>
										<Label>Volume de calda (L/ha)</Label>
										<Input
											placeholder="Ex: 150 L/ha"
											value={volumeCalda}
											onChange={(e) =>
												setVolumeCalda(e.target.value)
											}
											maxLength={50}
										/>
									</div>
								</div>
							</div>
						</div>

						{/* Agendamento */}
						<div className="dialog-section">
							<p className="dialog-section__title">Agendamento</p>
							<div className="dialog-section__fields">
								<div>
									<Label>Horário</Label>
									<Input
										type="time"
										value={horario}
										onChange={(e) =>
											setHorario(e.target.value)
										}
									/>
								</div>
								<div>
									<Label>Observação (opcional)</Label>
									<Input
										placeholder="Ex: Condições climáticas favoráveis..."
										value={observacao}
										onChange={(e) =>
											setObservacao(e.target.value)
										}
										maxLength={200}
									/>
								</div>
							</div>
						</div>

						<Button
							onClick={handleSave}
							className="w-full"
							disabled={
								!culturaId ||
								!produto ||
								culturas.length === 0 ||
								saving
							}
						>
							{saving ? "Salvando..." : "Salvar"}
						</Button>
					</div>
				</DialogContent>
			</Dialog>

			{/* Modal da Calculadora de Calda */}
			<CalculadoraCaldaDialog
				open={calcOpen}
				onOpenChange={setCalcOpen}
				onApplyResults={handleApplyCalcResults}
			/>
		</>
	);
}
