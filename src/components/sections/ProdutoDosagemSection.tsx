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
import { Calculator, Package } from "lucide-react";
import { type ProdutoEstoque } from "@/lib/db";
import "../../styles/components/NovaIrrigacaoDialog.css";

const PRODUTOS = [
	"Fungicida",
	"Herbicida",
	"Inseticida",
	"Acaricida",
	"Adjuvante",
	"Fertilizante foliar",
	"Outro",
];

interface Props {
	produto: string;
	onProdutoChange: (produto: string) => void;
	dosagem: string;
	onDosagemChange: (dosagem: string) => void;
	volumeCalda: string;
	onVolumeCalcaChange: (volume: string) => void;
	produtosEstoque: ProdutoEstoque[];
	selectedStockProduct: ProdutoEstoque | null;
	onCalcularCalda: () => void;
}

export function ProdutoDosagemSection({
	produto,
	onProdutoChange,
	dosagem,
	onDosagemChange,
	volumeCalda,
	onVolumeCalcaChange,
	produtosEstoque,
	selectedStockProduct,
	onCalcularCalda,
}: Props) {
	return (
		<div className="dialog-section">
			<div className="flex items-center justify-between mb-2">
				<p className="dialog-section__title" style={{ margin: 0 }}>
					Produto & Dosagem
				</p>
				<Button
					type="button"
					variant="outline"
					size="sm"
					className="h-7 text-xs gap-1.5 text-primary border-primary/30 hover:bg-primary/10"
					onClick={onCalcularCalda}
				>
					<Calculator className="h-3.5 w-3.5" />
					Calcular Calda
				</Button>
			</div>

			<div className="dialog-section__fields">
				<div>
					<Label>Tipo / Nome do Produto</Label>
					<Select value={produto} onValueChange={onProdutoChange}>
						<SelectTrigger>
							<SelectValue placeholder="Selecione o produto do estoque ou tipo" />
						</SelectTrigger>
						<SelectContent>
							{produtosEstoque.length > 0 && (
								<>
									<div className="px-2 py-1.5 text-[11px] font-bold text-emerald-600 uppercase tracking-wider">
										Produtos do Estoque
									</div>
									{produtosEstoque.map((p) => (
										<SelectItem key={p.id} value={p.nome}>
											<div className="flex items-center justify-between w-full gap-2">
												<span>{p.nome}</span>
												<span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 ml-2">
													({p.quantidade_atual}{" "}
													{p.unidade} disp.)
												</span>
											</div>
										</SelectItem>
									))}
									<div className="border-t my-1" />
									<div className="px-2 py-1.5 text-[11px] font-bold text-muted-foreground uppercase tracking-wider">
										Categorias Gerais
									</div>
								</>
							)}
							{PRODUTOS.map((p) => (
								<SelectItem key={p} value={p}>
									{p}
								</SelectItem>
							))}
						</SelectContent>
					</Select>

					{selectedStockProduct && (
						<div className="mt-2 text-xs p-2.5 rounded-xl bg-muted/60 border flex items-center justify-between">
							<span className="flex items-center gap-1.5 text-muted-foreground font-medium">
								<Package className="h-4 w-4 text-emerald-500" />
								Estoque de{" "}
								<strong className="text-foreground">
									{selectedStockProduct.nome}
								</strong>
								:
							</span>
							<strong
								className={
									selectedStockProduct.quantidade_atual > 0
										? "text-emerald-600 dark:text-emerald-400 font-bold"
										: "text-destructive font-bold"
								}
							>
								{selectedStockProduct.quantidade_atual}{" "}
								{selectedStockProduct.unidade} disponíveis
							</strong>
						</div>
					)}
				</div>
				<div className="dialog-grid-2">
					<div>
						<Label>Dosagem (L/ha ou g/ha)</Label>
						<Input
							placeholder="Ex: 2,5 L/ha"
							value={dosagem}
							onChange={(e) => onDosagemChange(e.target.value)}
							maxLength={50}
						/>
					</div>
					<div>
						<Label>Volume de calda (L/ha)</Label>
						<Input
							placeholder="Ex: 150 L/ha"
							value={volumeCalda}
							onChange={(e) =>
								onVolumeCalcaChange(e.target.value)
							}
							maxLength={50}
						/>
					</div>
				</div>
			</div>
		</div>
	);
}
