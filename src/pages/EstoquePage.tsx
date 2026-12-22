import { useState, useEffect, useCallback, useMemo, useRef } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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
import {
	Sheet,
	SheetContent,
	SheetHeader,
	SheetTitle,
	SheetDescription,
} from "@/components/ui/sheet";
import {
	Package,
	Plus,
	Search,
	AlertTriangle,
	Boxes,
	Trash2,
	Edit2,
	TrendingDown,
	CheckCircle2,
	Camera,
	Loader2,
} from "lucide-react";
import {
	getProdutos,
	addProdutoEstoque,
	updateProdutoEstoque,
	deleteProdutoEstoque,
	type ProdutoEstoque,
} from "@/lib/db";
import { api } from "@/services/api";
import type { CategoriaProduto, UnidadeMedida } from "@/types/produto.types";
import { toast } from "sonner";
import "../styles/EstoquePage.css";

async function compressImageToBase64(file: File): Promise<{ base64: string; mimeType: string }> {
	return new Promise((resolve, reject) => {
		const reader = new FileReader();
		reader.onerror = () => reject(new Error("Falha ao ler a imagem"));
		reader.onload = () => {
			const img = new Image();
			img.onerror = () => reject(new Error("Formato de imagem inválido"));
			img.onload = () => {
				const maxSide = 1280;
				const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
				const canvas = document.createElement("canvas");
				canvas.width = Math.round(img.width * scale);
				canvas.height = Math.round(img.height * scale);
				const ctx = canvas.getContext("2d");
				if (!ctx) {
					reject(new Error("Erro ao processar imagem"));
					return;
				}
				ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
				const dataUrl = canvas.toDataURL("image/jpeg", 0.82);
				resolve({
					base64: dataUrl.replace(/^data:image\/jpeg;base64,/, ""),
					mimeType: "image/jpeg",
				});
			};
			img.src = String(reader.result);
		};
		reader.readAsDataURL(file);
	});
}

const CATEGORIAS: CategoriaProduto[] = [
	"Fungicida",
	"Herbicida",
	"Inseticida",
	"Acaricida",
];

const UNIDADES: UnidadeMedida[] = ["L", "kg", "mL", "g"];

export default function EstoquePage() {
	const [produtos, setProdutos] = useState<ProdutoEstoque[]>([]);
	const [loading, setLoading] = useState(true);
	const [busca, setBusca] = useState("");
	const [categoriaFiltro, setCategoriaFiltro] = useState<string>("todas");

	const [dialogOpen, setDialogOpen] = useState(false);
	const [editingProduto, setEditingProduto] = useState<ProdutoEstoque | null>(
		null,
	);

	const [nome, setNome] = useState("");
	const [categoria, setCategoria] = useState<CategoriaProduto>("Herbicida");
	const [quantidade, setQuantidade] = useState("");
	const [unidade, setUnidade] = useState<UnidadeMedida>("L");
	const [estoqueMinimo, setEstoqueMinimo] = useState("");
	const [lendoFoto, setLendoFoto] = useState(false);
	const fotoInputRef = useRef<HTMLInputElement | null>(null);

	const handleFotoChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
		const file = e.target.files?.[0];
		e.target.value = "";
		if (!file) return;

		setLendoFoto(true);
		try {
			const { base64, mimeType } = await compressImageToBase64(file);
			const extraido = await api.post<{
				nome: string;
				categoria: CategoriaProduto;
				quantidade_atual: number;
				unidade: UnidadeMedida;
				estoque_minimo: number;
				observacao?: string;
			}>("/ia/ler-produto", { imageBase64: base64, mimeType });

			setEditingProduto(null);
			setNome(extraido.nome);
			setCategoria(extraido.categoria);
			setQuantidade(String(extraido.quantidade_atual));
			setUnidade(extraido.unidade);
			setEstoqueMinimo(String(extraido.estoque_minimo));
			setDialogOpen(true);
			toast.success(
				extraido.observacao
					? `Produto identificado! ${extraido.observacao}`
					: "Produto identificado pela IA! Confira os dados e salve.",
			);
		} catch (err: unknown) {
			toast.error(
				(err as Error).message || "Não foi possível ler a imagem com IA",
			);
		} finally {
			setLendoFoto(false);
		}
	};

	const carregarProdutos = useCallback(async () => {
		try {
			setLoading(true);
			const data = await getProdutos();
			setProdutos(data);
		} catch {
			toast.error("Erro ao carregar o estoque de produtos");
		} finally {
			setLoading(false);
		}
	}, []);

	useEffect(() => {
		carregarProdutos();
	}, [carregarProdutos]);

	const handleOpenNewDialog = () => {
		setEditingProduto(null);
		setNome("");
		setCategoria("Herbicida");
		setQuantidade("");
		setUnidade("L");
		setEstoqueMinimo("10");
		setDialogOpen(true);
	};

	const handleOpenEditDialog = (p: ProdutoEstoque) => {
		setEditingProduto(p);
		setNome(p.nome);
		setCategoria(p.categoria);
		setQuantidade(String(p.quantidade_atual));
		setUnidade(p.unidade);
		setEstoqueMinimo(String(p.estoque_minimo));
		setDialogOpen(true);
	};

	const handleSave = async () => {
		if (!nome.trim()) {
			toast.error("Informe o nome do produto");
			return;
		}
		const valQtd = Number(quantidade);
		if (isNaN(valQtd) || valQtd < 0) {
			toast.error("Informe uma quantidade válida");
			return;
		}
		const valMin = Number(estoqueMinimo) || 0;

		try {
			if (editingProduto) {
				await updateProdutoEstoque(editingProduto.id, {
					nome: nome.trim(),
					categoria,
					quantidade_atual: valQtd,
					unidade,
					estoque_minimo: valMin,
				});
				toast.success("Produto atualizado com sucesso!");
			} else {
				await addProdutoEstoque(
					nome.trim(),
					categoria,
					valQtd,
					unidade,
					valMin,
				);
				toast.success("Produto cadastrado no estoque!");
			}
			setDialogOpen(false);
			carregarProdutos();
		} catch {
			toast.error("Erro ao salvar produto no estoque");
		}
	};

	const handleDelete = async (id: string, nomeProd: string) => {
		if (!confirm(`Tem certeza que deseja remover ${nomeProd} do estoque?`))
			return;
		try {
			await deleteProdutoEstoque(id);
			toast.success("Produto removido do estoque!");
			carregarProdutos();
		} catch {
			toast.error("Erro ao remover produto");
		}
	};

	const produtosFiltrados = useMemo(() => {
		return produtos.filter((p) => {
			const matchBusca = p.nome
				.toLowerCase()
				.includes(busca.toLowerCase());
			const matchCat =
				categoriaFiltro === "todas" || p.categoria === categoriaFiltro;
			return matchBusca && matchCat;
		});
	}, [produtos, busca, categoriaFiltro]);

	const totalProdutos = produtos.length;
	const produtosAlerta = produtos.filter(
		(p) => p.quantidade_atual <= p.estoque_minimo,
	).length;
	const volumeTotalL = produtos
		.filter((p) => p.unidade === "L" || p.unidade === "mL")
		.reduce(
			(acc, p) =>
				acc +
				(p.unidade === "mL"
					? p.quantidade_atual / 1000
					: p.quantidade_atual),
			0,
		);

	if (loading) {
		return (
			<div className="estoque-loading">
				<div className="estoque-loading-spinner" />
			</div>
		);
	}

	return (
		<div className="estoque-container">
			<div className="estoque-header">
				<div>
					<h2 className="estoque-header__title">
						<Package className="estoque-header__icon" /> Controle de
						Estoque
					</h2>
					<p className="estoque-header__subtitle">
						Gestão de insumos, defensivos e saldos em tempo real
					</p>
				</div>
				<div className="flex items-center gap-2">
					<input
						ref={fotoInputRef}
						type="file"
						accept="image/*"
						capture="environment"
						onChange={handleFotoChange}
						className="hidden"
					/>
					<Button
						variant="secondary"
						onClick={() => fotoInputRef.current?.click()}
						disabled={lendoFoto}
						className="gap-2"
					>
						{lendoFoto ? (
							<Loader2 className="h-4 w-4 animate-spin" />
						) : (
							<Camera className="h-4 w-4" />
						)}
						{lendoFoto ? "Lendo rótulo…" : "Ler rótulo / NF"}
					</Button>
					<Button
						onClick={handleOpenNewDialog}
						className="estoque-header__button"
					>
						<Plus className="h-4 w-4" /> Novo Produto
					</Button>
				</div>
			</div>

			<div className="estoque-kpis">
				<Card className="estoque-kpi-card">
					<CardContent className="estoque-kpi-content">
						<div className="estoque-kpi-icon estoque-kpi-icon--primary">
							<Boxes className="estoque-kpi-icon-inner" />
						</div>
						<div>
							<p className="estoque-kpi-text-value">
								{totalProdutos}
							</p>
							<p className="estoque-kpi-text-label">
								Produtos Cadastrados
							</p>
						</div>
					</CardContent>
				</Card>

				<Card className="estoque-kpi-card">
					<CardContent className="estoque-kpi-content">
						<div
							className={`estoque-kpi-icon ${produtosAlerta > 0 ? "estoque-kpi-icon--alert" : "estoque-kpi-icon--alert-success"}`}
						>
							<AlertTriangle className="estoque-kpi-icon-inner" />
						</div>
						<div>
							<p className="estoque-kpi-text-value">
								{produtosAlerta}
							</p>
							<p className="estoque-kpi-text-label">
								Estoque Baixo / Alerta
							</p>
						</div>
					</CardContent>
				</Card>

				<Card className="estoque-kpi-card">
					<CardContent className="estoque-kpi-content">
						<div className="estoque-kpi-icon estoque-kpi-icon--volume">
							<Package className="estoque-kpi-icon-inner" />
						</div>
						<div>
							<p className="estoque-kpi-text-value">
								{volumeTotalL.toLocaleString("pt-BR", {
									maximumFractionDigits: 1,
								})}{" "}
								L
							</p>
							<p className="estoque-kpi-text-label">
								Volume Líquido Total
							</p>
						</div>
					</CardContent>
				</Card>
			</div>

			<Card className="estoque-filters">
				<CardContent className="estoque-filters-content">
					<div className="estoque-search-wrapper">
						<Search className="estoque-search-icon" />
						<Input
							type="text"
							placeholder="Buscar por nome do produto..."
							value={busca}
							onChange={(e) => setBusca(e.target.value)}
							className="estoque-search-input"
						/>
					</div>

					<div className="estoque-filters-select-group">
						<Label className="estoque-filters-label">
							Categoria:
						</Label>
						<Select
							value={categoriaFiltro}
							onValueChange={setCategoriaFiltro}
						>
							<SelectTrigger className="estoque-filters-select">
								<SelectValue placeholder="Todas" />
							</SelectTrigger>
							<SelectContent>
								<SelectItem value="todas">Todas</SelectItem>
								{CATEGORIAS.map((c) => (
									<SelectItem key={c} value={c}>
										{c}
									</SelectItem>
								))}
							</SelectContent>
						</Select>
					</div>
				</CardContent>
			</Card>

			{produtosFiltrados.length === 0 ? (
				<Card className="estoque-empty">
					<CardContent>
						<Boxes className="estoque-empty-icon" />
						<p className="estoque-empty-title">
							Nenhum produto em estoque
						</p>
						<p className="estoque-empty-subtitle">
							Cadastre seus insumos para ter controle automático
							de consumo.
						</p>
						<Button
							onClick={handleOpenNewDialog}
							className="gap-2 mt-4"
						>
							<Plus className="h-4 w-4" /> Cadastrar Primeiro
							Produto
						</Button>
					</CardContent>
				</Card>
			) : (
				<div className="estoque-grid">
					{produtosFiltrados.map((p) => {
						const emAlerta =
							p.quantidade_atual <= p.estoque_minimo &&
							p.quantidade_atual > 0;
						const esgotado = p.quantidade_atual === 0;

						return (
							<Card key={p.id} className="estoque-product-card">
								<CardHeader className="estoque-product-header">
									<div className="estoque-product-header-content">
										<div>
											<span className="estoque-product-category">
												{p.categoria}
											</span>
											<CardTitle className="estoque-product-title">
												{p.nome}
											</CardTitle>
										</div>
										{esgotado ? (
											<span className="estoque-product-status estoque-product-status--esgotado">
												<AlertTriangle className="h-3 w-3" />{" "}
												Esgotado
											</span>
										) : emAlerta ? (
											<span className="estoque-product-status estoque-product-status--alerta">
												<TrendingDown className="h-3 w-3" />{" "}
												Estoque Baixo
											</span>
										) : (
											<span className="estoque-product-status estoque-product-status--disponivel">
												<CheckCircle2 className="h-3 w-3" />{" "}
												Em Estoque
											</span>
										)}
									</div>
								</CardHeader>

								<CardContent className="estoque-product-content">
									<div className="estoque-product-stock">
										<div>
											<span className="estoque-product-stock-label">
												Saldo Disponível
											</span>
											<strong className="estoque-product-stock-value">
												{p.quantidade_atual.toLocaleString(
													"pt-BR",
												)}{" "}
												{p.unidade}
											</strong>
										</div>
										<div className="estoque-product-minimum">
											<span className="estoque-product-minimum-label">
												Estoque Mínimo
											</span>
											<span className="estoque-product-minimum-value">
												{p.estoque_minimo} {p.unidade}
											</span>
										</div>
									</div>

									<div className="estoque-product-actions">
										<Button
											variant="outline"
											size="sm"
											onClick={() =>
												handleOpenEditDialog(p)
											}
											className="estoque-product-action-edit"
										>
											<Edit2 className="h-3.5 w-3.5" />{" "}
											Editar
										</Button>
										<Button
											variant="ghost"
											size="icon"
											onClick={() =>
												handleDelete(p.id, p.nome)
											}
											className="estoque-product-action-delete"
										>
											<Trash2 className="h-4 w-4" />
										</Button>
									</div>
								</CardContent>
							</Card>
						);
					})}
				</div>
			)}

			<Sheet open={dialogOpen} onOpenChange={setDialogOpen}>
				<SheetContent
					side="right"
					className="w-full sm:max-w-md p-0 flex flex-col bg-card border-l border-border"
				>
					<SheetHeader className="px-6 py-4 border-b border-border text-left shrink-0">
						<SheetTitle className="estoque-dialog-title pr-8">
							<Package className="h-5 w-5 text-primary" aria-hidden="true" />
							{editingProduto
								? "Editar produto"
								: "Novo produto no estoque"}
						</SheetTitle>
						<SheetDescription>
							Defina categoria, unidade e estoque mínimo para alertas automáticos.
						</SheetDescription>
					</SheetHeader>

					<div className="flex-1 overflow-y-auto px-6 py-5 estoque-dialog-content">
						<div className="estoque-dialog-field">
							<Label htmlFor="est-nome" className="estoque-dialog-label">
								Nome do produto
							</Label>
							<Input
								id="est-nome"
								type="text"
								placeholder="Ex: HEAT, AMINOL 806, OPERA…"
								value={nome}
								onChange={(e) => setNome(e.target.value)}
							/>
						</div>

						<div className="estoque-dialog-grid">
							<div className="estoque-dialog-field">
								<Label className="estoque-dialog-label">
									Categoria
								</Label>
								<Select
									value={categoria}
									onValueChange={(v) =>
										setCategoria(v as CategoriaProduto)
									}
								>
									<SelectTrigger className="text-sm">
										<SelectValue />
									</SelectTrigger>
									<SelectContent>
										{CATEGORIAS.map((c) => (
											<SelectItem key={c} value={c}>
												{c}
											</SelectItem>
										))}
									</SelectContent>
								</Select>
							</div>

							<div className="estoque-dialog-field">
								<Label className="estoque-dialog-label">
									Unidade
								</Label>
								<Select
									value={unidade}
									onValueChange={(v) =>
										setUnidade(v as UnidadeMedida)
									}
								>
									<SelectTrigger className="text-sm">
										<SelectValue />
									</SelectTrigger>
									<SelectContent>
										{UNIDADES.map((u) => (
											<SelectItem key={u} value={u}>
												{u}
											</SelectItem>
										))}
									</SelectContent>
								</Select>
							</div>
						</div>

						<div className="estoque-dialog-grid">
							<div className="estoque-dialog-field">
								<Label htmlFor="est-qtd" className="estoque-dialog-label">
									Saldo atual
								</Label>
								<Input
									id="est-qtd"
									type="number"
									min="0"
									step="0.1"
									placeholder="Ex: 50"
									value={quantidade}
									onChange={(e) => setQuantidade(e.target.value)}
									className="font-data"
								/>
							</div>

							<div className="estoque-dialog-field">
								<Label htmlFor="est-min" className="estoque-dialog-label">
									Estoque mínimo (alerta)
								</Label>
								<Input
									id="est-min"
									type="number"
									min="0"
									step="0.1"
									placeholder="Ex: 10"
									value={estoqueMinimo}
									onChange={(e) => setEstoqueMinimo(e.target.value)}
									className="font-data"
								/>
							</div>
						</div>
					</div>

					<div className="flex items-center justify-end gap-2 px-6 py-4 border-t border-border bg-card shrink-0">
						<Button
							type="button"
							variant="outline"
							onClick={() => setDialogOpen(false)}
						>
							Cancelar
						</Button>
						<Button
							type="button"
							onClick={handleSave}
							className="estoque-dialog-button-save"
						>
							{editingProduto
								? "Salvar alterações"
								: "Cadastrar produto"}
						</Button>
					</div>
				</SheetContent>
			</Sheet>
		</div>
	);
}
