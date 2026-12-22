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
import { Calculator, Package, Plus, Trash2 } from "lucide-react";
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

const MAX_ITENS_MISTURA = 8;

export interface MisturaItemDraft {
	key: string;
	produto: string;
	dosagem: string;
	quantidadeTotal?: number | null;
}

interface Props {
	itens: MisturaItemDraft[];
	onUpdateItem: (
		key: string,
		patch: Partial<Pick<MisturaItemDraft, "produto" | "dosagem" | "quantidadeTotal">>,
	) => void;
	onAddItem: () => void;
	onRemoveItem: (key: string) => void;
	volumeCalda: string;
	onVolumeCalcaChange: (volume: string) => void;
	produtosEstoque: ProdutoEstoque[];
	onCalcularCalda: () => void;
}

export function ProdutoDosagemSection({
	itens,
	onUpdateItem,
	onAddItem,
	onRemoveItem,
	volumeCalda,
	onVolumeCalcaChange,
	produtosEstoque,
	onCalcularCalda,
}: Props) {
	const findStock = (val: string) =>
		produtosEstoque.find(
			(p) =>
				p.nome.toLowerCase() === val.trim().toLowerCase() || p.id === val,
		) ?? null;

	return (
		<div className="dialog-section">
			<div className="flex items-center justify-between gap-2 mb-2">
				<p className="dialog-section__title" style={{ margin: 0 }}>
					{itens.length > 1
						? `Mistura de tanque (${itens.length} produtos)`
						: "Produto & Dosagem"}
				</p>
				<Button
					type="button"
					variant="outline"
					size="sm"
					className="h-7 text-xs gap-1.5 text-primary border-primary/30 hover:bg-primary/10"
					onClick={onCalcularCalda}
				>
					<Calculator className="h-3.5 w-3.5" aria-hidden="true" />
					Calcular calda
				</Button>
			</div>

			<div className="dialog-section__fields">
				<div className="space-y-3">
					{itens.map((item, idx) => {
						const stock = item.produto ? findStock(item.produto) : null;
						const customValue =
							item.produto &&
							!stock &&
							!PRODUTOS.includes(item.produto)
								? item.produto
								: null;

						return (
							<div
								key={item.key}
								className="rounded-lg border border-border bg-background/60 p-3 space-y-2.5"
							>
								<div className="flex items-center justify-between gap-2">
									<span className="text-xs font-semibold text-muted-foreground">
										Produto {idx + 1}
									</span>
									{itens.length > 1 && (
										<Button
											type="button"
											variant="ghost"
											size="sm"
											onClick={() => onRemoveItem(item.key)}
											aria-label={`Remover produto ${idx + 1}`}
											className="h-7 px-2 text-xs text-muted-foreground hover:text-destructive"
										>
											<Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
										</Button>
									)}
								</div>

								<div className="dialog-grid-2">
									<div>
										<Label htmlFor={`prod-select-${item.key}`}>
											Insumo ou tipo
										</Label>
										<Select
											value={item.produto}
											onValueChange={(val) =>
												onUpdateItem(item.key, {
													produto: val,
													quantidadeTotal: null,
												})
											}
										>
											<SelectTrigger id={`prod-select-${item.key}`}>
												<SelectValue placeholder="Selecione do estoque ou tipo" />
											</SelectTrigger>
											<SelectContent>
												{customValue && (
													<SelectItem value={customValue}>
														{customValue}
													</SelectItem>
												)}
												{produtosEstoque.length > 0 && (
													<>
														<div className="px-2 py-1.5 text-xs font-semibold text-primary">
															Produtos do estoque
														</div>
														{produtosEstoque.map((p) => (
															<SelectItem key={p.id} value={p.nome}>
																<div className="flex items-center justify-between w-full gap-2">
																	<span>{p.nome}</span>
																	<span className="text-xs font-semibold text-primary font-data ml-2">
																		({p.quantidade_atual} {p.unidade} disp.)
																	</span>
																</div>
															</SelectItem>
														))}
														<div className="border-t border-border my-1" />
														<div className="px-2 py-1.5 text-xs font-semibold text-muted-foreground">
															Categorias gerais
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
									</div>

									<div>
										<Label htmlFor={`dose-input-${item.key}`}>
											Dosagem (L/ha ou kg/ha)
										</Label>
										<Input
											id={`dose-input-${item.key}`}
											placeholder="Ex: 1,5 L/ha"
											value={item.dosagem}
											onChange={(e) =>
												onUpdateItem(item.key, {
													dosagem: e.target.value,
													quantidadeTotal: null,
												})
											}
											maxLength={50}
											className="font-data"
										/>
									</div>
								</div>

								{stock && (
									<div className="text-xs px-2.5 py-2 rounded-lg bg-card border border-border flex flex-wrap items-center justify-between gap-2">
										<span className="flex items-center gap-1.5 text-muted-foreground font-medium">
											<Package
												className="h-3.5 w-3.5 text-primary shrink-0"
												aria-hidden="true"
											/>
											Estoque de{" "}
											<strong className="text-foreground">{stock.nome}</strong>
											{item.quantidadeTotal && item.quantidadeTotal > 0 ? (
												<span className="font-data text-foreground">
													(abater {item.quantidadeTotal.toFixed(2)} {stock.unidade})
												</span>
											) : null}
										</span>
										<strong
											className={`font-data ${
												stock.quantidade_atual > 0
													? "text-primary font-bold"
													: "text-destructive font-bold"
											}`}
										>
											{stock.quantidade_atual} {stock.unidade} disp.
										</strong>
									</div>
								)}
							</div>
						);
					})}
				</div>

				{itens.length < MAX_ITENS_MISTURA && (
					<Button
						type="button"
						variant="outline"
						size="sm"
						onClick={onAddItem}
						className="w-full border-dashed text-xs gap-1.5"
					>
						<Plus className="h-3.5 w-3.5" aria-hidden="true" />
						Adicionar outro produto à mistura de tanque
					</Button>
				)}

				<div>
					<Label htmlFor="volume-calda-input">Volume de calda (L/ha ou total)</Label>
					<Input
						id="volume-calda-input"
						placeholder="Ex: 150 L/ha"
						value={volumeCalda}
						onChange={(e) => onVolumeCalcaChange(e.target.value)}
						maxLength={50}
						className="font-data"
					/>
				</div>
			</div>
		</div>
	);
}
