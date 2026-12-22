import { useState, useEffect } from "react";
import {
	Dialog,
	DialogContent,
	DialogHeader,
	DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import {
	getCulturas,
	addPulverizacao,
	getProdutos,
	deduzirEstoqueProduto,
	type Cultura,
	type ProdutoEstoque,
} from "@/lib/db";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { CalculadoraCaldaDialog } from "@/components/CalculadoraCaldaDialog";
import { CulturaSection } from "@/components/sections/CulturaSection";
import { ProdutoDosagemSection } from "@/components/sections/ProdutoDosagemSection";
import { AgendamentoSection } from "@/components/sections/AgendamentoSection";
import "../styles/components/NovaIrrigacaoDialog.css";

interface Props {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	defaultDate: string;
	onSaved: () => void;
}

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
	const [produtosEstoque, setProdutosEstoque] = useState<ProdutoEstoque[]>(
		[],
	);
	const [selectedStockProduct, setSelectedStockProduct] =
		useState<ProdutoEstoque | null>(null);
	const [saving, setSaving] = useState(false);
	const [loadingCulturas, setLoadingCulturas] = useState(false);
	const [calcOpen, setCalcOpen] = useState(false);
	const [calcProdutoTotal, setCalcProdutoTotal] = useState<number | null>(
		null,
	);

	const navigate = useNavigate();

	useEffect(() => {
		if (open) {
			setLoadingCulturas(true);
			Promise.all([getCulturas(), getProdutos()])
				.then(([cList, pList]) => {
					setCulturas(cList);
					setProdutosEstoque(pList);
				})
				.catch((e) => {
					console.error(e);
					toast.error("Erro ao carregar dados para o agendamento");
				})
				.finally(() => setLoadingCulturas(false));
		}
	}, [open]);

	const handleSelectProduto = (val: string) => {
		setProduto(val);
		const found = produtosEstoque.find(
			(p) => p.nome === val || p.id === val,
		);
		setSelectedStockProduct(found || null);
	};

	const handleApplyCalcResults = (results: {
		volumeCalda: string;
		dosagem: string;
		produto1Total?: number;
	}) => {
		setVolumeCalda(results.volumeCalda);
		setDosagem(results.dosagem);
		if (results.produto1Total && results.produto1Total > 0) {
			setCalcProdutoTotal(results.produto1Total);
		}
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

			if (selectedStockProduct) {
				const matchNumero = dosagem
					.replace(",", ".")
					.match(/(\d+(?:\.\d+)?)/);
				const numDosagem = matchNumero ? parseFloat(matchNumero[1]) : NaN;
				const qtdAbater =
					calcProdutoTotal && calcProdutoTotal > 0
						? calcProdutoTotal
						: !isNaN(numDosagem) && numDosagem > 0
							? numDosagem
							: 1;
				try {
					await deduzirEstoqueProduto(selectedStockProduct.id, qtdAbater);
					toast.success(
						`Pulverização agendada! Estoque de ${selectedStockProduct.nome} atualizado (-${qtdAbater} ${selectedStockProduct.unidade}).`,
					);
				} catch {
					toast.warning(
						`Pulverização agendada, mas não foi possível deduzir o estoque de ${selectedStockProduct.nome}. Atualize manualmente.`,
					);
				}
			} else {
				toast.success("Pulverização agendada!");
			}

			setCulturaId("");
			setHorario("06:00");
			setProduto("");
			setDosagem("");
			setVolumeCalda("");
			setObservacao("");
			setSelectedStockProduct(null);
			setCalcProdutoTotal(null);
			onOpenChange(false);
			onSaved();
		} catch {
			toast.error("Erro ao salvar agendamento");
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
						<CulturaSection
							culturaId={culturaId}
							onCulturaChange={setCulturaId}
							culturas={culturas}
							loading={loadingCulturas}
							onGoToCulturas={handleGoToCulturas}
						/>

						<ProdutoDosagemSection
							produto={produto}
							onProdutoChange={handleSelectProduto}
							dosagem={dosagem}
							onDosagemChange={setDosagem}
							volumeCalda={volumeCalda}
							onVolumeCalcaChange={setVolumeCalda}
							produtosEstoque={produtosEstoque}
							selectedStockProduct={selectedStockProduct}
							onCalcularCalda={() => setCalcOpen(true)}
						/>

						<AgendamentoSection
							horario={horario}
							onHorarioChange={setHorario}
							observacao={observacao}
							onObservacaoChange={setObservacao}
						/>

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

			<CalculadoraCaldaDialog
				open={calcOpen}
				onOpenChange={setCalcOpen}
				onApplyResults={handleApplyCalcResults}
			/>
		</>
	);
}
