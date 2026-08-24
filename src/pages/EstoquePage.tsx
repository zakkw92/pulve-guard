import { useState, useEffect, useCallback, useMemo } from "react";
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
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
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
} from "lucide-react";
import {
  getProdutos,
  addProdutoEstoque,
  updateProdutoEstoque,
  deleteProdutoEstoque,
  type ProdutoEstoque,
} from "@/lib/db";
import type { CategoriaProduto, UnidadeMedida } from "@/types/produto.types";
import { toast } from "sonner";
import "../styles/pages.css";

const CATEGORIAS: CategoriaProduto[] = [
  "Fungicida",
  "Herbicida",
  "Inseticida",
  "Acaricida",
  "Adjuvante",
  "Fertilizante",
  "Outro",
];

const UNIDADES: UnidadeMedida[] = ["L", "kg", "mL", "g"];

export default function EstoquePage() {
  const [produtos, setProdutos] = useState<ProdutoEstoque[]>([]);
  const [loading, setLoading] = useState(true);
  const [busca, setBusca] = useState("");
  const [categoriaFiltro, setCategoriaFiltro] = useState<string>("todas");

  // Dialog State
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingProduto, setEditingProduto] = useState<ProdutoEstoque | null>(null);

  // Form State
  const [nome, setNome] = useState("");
  const [categoria, setCategoria] = useState<CategoriaProduto>("Herbicida");
  const [quantidade, setQuantidade] = useState("");
  const [unidade, setUnidade] = useState<UnidadeMedida>("L");
  const [estoqueMinimo, setEstoqueMinimo] = useState("");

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
        await addProdutoEstoque(nome.trim(), categoria, valQtd, unidade, valMin);
        toast.success("Produto cadastrado no estoque!");
      }
      setDialogOpen(false);
      carregarProdutos();
    } catch {
      toast.error("Erro ao salvar produto no estoque");
    }
  };

  const handleDelete = async (id: string, nomeProd: string) => {
    if (!confirm(`Tem certeza que deseja remover ${nomeProd} do estoque?`)) return;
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
      const matchBusca = p.nome.toLowerCase().includes(busca.toLowerCase());
      const matchCat = categoriaFiltro === "todas" || p.categoria === categoriaFiltro;
      return matchBusca && matchCat;
    });
  }, [produtos, busca, categoriaFiltro]);

  const totalProdutos = produtos.length;
  const produtosAlerta = produtos.filter((p) => p.quantidade_atual <= p.estoque_minimo).length;
  const volumeTotalL = produtos
    .filter((p) => p.unidade === "L" || p.unidade === "mL")
    .reduce((acc, p) => acc + (p.unidade === "mL" ? p.quantidade_atual / 1000 : p.quantidade_atual), 0);

  if (loading) {
    return (
      <div className="page-loading">
        <div className="page-loading__spinner" />
      </div>
    );
  }

  return (
    <div className="space-y-6 w-full max-w-7xl mx-auto px-2 sm:px-4 pb-16">
      {/* Hero Header */}
      <div className="rounded-2xl p-6 bg-gradient-to-r from-green-900 via-emerald-800 to-green-950 text-white flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-md w-full">
        <div>
          <h2 className="text-2xl font-bold leading-none flex items-center gap-2">
            <Package className="h-6 w-6 text-emerald-400" /> Controle de Estoque
          </h2>
          <p className="text-sm text-white/70 mt-1">
            Gestão de insumos, defensivos e saldos em tempo real
          </p>
        </div>
        <div>
          <Button onClick={handleOpenNewDialog} className="bg-white/15 hover:bg-white/25 text-white border border-white/30 gap-2 font-semibold transition-all shadow-sm">
            <Plus className="h-4 w-4" /> Novo Produto
          </Button>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 w-full">
        <Card className="rounded-2xl shadow-sm border bg-card">
          <CardContent className="p-5 flex items-center gap-4">
            <div className="h-12 w-12 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
              <Boxes className="h-6 w-6" />
            </div>
            <div>
              <p className="text-2xl font-bold text-foreground leading-none">{totalProdutos}</p>
              <p className="text-xs text-muted-foreground font-medium mt-1">Produtos Cadastrados</p>
            </div>
          </CardContent>
        </Card>

        <Card className="rounded-2xl shadow-sm border bg-card">
          <CardContent className="p-5 flex items-center gap-4">
            <div className={`h-12 w-12 rounded-xl flex items-center justify-center shrink-0 ${produtosAlerta > 0 ? "bg-amber-500/20 text-amber-600 dark:text-amber-400" : "bg-emerald-500/10 text-emerald-600"}`}>
              <AlertTriangle className="h-6 w-6" />
            </div>
            <div>
              <p className="text-2xl font-bold text-foreground leading-none">{produtosAlerta}</p>
              <p className="text-xs text-muted-foreground font-medium mt-1">Estoque Baixo / Alerta</p>
            </div>
          </CardContent>
        </Card>

        <Card className="rounded-2xl shadow-sm border bg-card">
          <CardContent className="p-5 flex items-center gap-4">
            <div className="h-12 w-12 rounded-xl bg-blue-500/10 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
              <Package className="h-6 w-6" />
            </div>
            <div>
              <p className="text-2xl font-bold text-foreground leading-none">{volumeTotalL.toLocaleString("pt-BR", { maximumFractionDigits: 1 })} L</p>
              <p className="text-xs text-muted-foreground font-medium mt-1">Volume Líquido Total</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filtros e Busca */}
      <Card className="w-full rounded-2xl border bg-card shadow-sm">
        <CardContent className="p-4 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              type="text"
              placeholder="Buscar por nome do produto..."
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              className="pl-9 text-xs"
            />
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <Label className="text-xs text-muted-foreground shrink-0">Categoria:</Label>
            <Select value={categoriaFiltro} onValueChange={setCategoriaFiltro}>
              <SelectTrigger className="w-[160px] h-9 text-xs">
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

      {/* Grid de Produtos em Estoque */}
      {produtosFiltrados.length === 0 ? (
        <Card className="w-full rounded-2xl p-6 text-center border bg-card">
          <CardContent className="empty-state">
            <div className="empty-state__icon-wrap">
              <Boxes className="empty-state__icon" />
            </div>
            <p className="empty-state__title">Nenhum produto em estoque</p>
            <p className="empty-state__sub">Cadastre seus insumos para ter controle automático de consumo.</p>
            <Button onClick={handleOpenNewDialog} className="mt-2 gap-2">
              <Plus className="h-4 w-4" /> Cadastrar Primeiro Produto
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 w-full">
          {produtosFiltrados.map((p) => {
            const emAlerta = p.quantidade_atual <= p.estoque_minimo && p.quantidade_atual > 0;
            const esgotado = p.quantidade_atual === 0;

            return (
              <Card key={p.id} className="rounded-2xl border bg-card shadow-sm hover:shadow-md transition-all flex flex-col justify-between">
                <CardHeader className="pb-2">
                  <div className="flex items-start justify-between">
                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground px-2 py-0.5 rounded-full bg-muted">
                        {p.categoria}
                      </span>
                      <CardTitle className="text-lg font-bold text-foreground mt-1.5">{p.nome}</CardTitle>
                    </div>
                    {esgotado ? (
                      <span className="inline-flex items-center gap-1 text-[11px] font-bold bg-destructive/10 text-destructive px-2.5 py-1 rounded-full">
                        <AlertTriangle className="h-3 w-3" /> Esgotado
                      </span>
                    ) : emAlerta ? (
                      <span className="inline-flex items-center gap-1 text-[11px] font-bold bg-amber-500/10 text-amber-600 dark:text-amber-400 px-2.5 py-1 rounded-full">
                        <TrendingDown className="h-3 w-3" /> Estoque Baixo
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-[11px] font-bold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 px-2.5 py-1 rounded-full">
                        <CheckCircle2 className="h-3 w-3" /> Em Estoque
                      </span>
                    )}
                  </div>
                </CardHeader>

                <CardContent className="space-y-3 pt-2">
                  <div className="bg-muted/40 p-3 rounded-xl flex items-center justify-between border">
                    <div>
                      <span className="text-[10px] text-muted-foreground block">Saldo Disponível</span>
                      <strong className="text-xl font-extrabold text-foreground">
                        {p.quantidade_atual.toLocaleString("pt-BR")} {p.unidade}
                      </strong>
                    </div>
                    <div className="text-right">
                      <span className="text-[10px] text-muted-foreground block">Estoque Mínimo</span>
                      <span className="text-xs font-semibold text-muted-foreground">
                        {p.estoque_minimo} {p.unidade}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center justify-end gap-2 pt-2 border-t">
                    <Button variant="outline" size="sm" onClick={() => handleOpenEditDialog(p)} className="gap-1 text-xs">
                      <Edit2 className="h-3.5 w-3.5" /> Editar
                    </Button>
                    <Button variant="ghost" size="icon" onClick={() => handleDelete(p.id, p.nome)} className="text-destructive hover:text-destructive hover:bg-destructive/10">
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* Modal Cadastro / Edição */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-md rounded-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-lg">
              <Package className="h-5 w-5 text-emerald-600" />
              {editingProduto ? "Editar Produto no Estoque" : "Cadastrar Novo Produto"}
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-4 py-2">
            <div>
              <Label className="text-xs font-semibold">Nome do Produto</Label>
              <Input type="text" placeholder="Ex: HEAT, AMINOL 806, OPERA..." value={nome} onChange={(e) => setNome(e.target.value)} />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label className="text-xs font-semibold">Categoria</Label>
                <Select value={categoria} onValueChange={(v) => setCategoria(v as CategoriaProduto)}>
                  <SelectTrigger className="text-xs">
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

              <div>
                <Label className="text-xs font-semibold">Unidade de Medida</Label>
                <Select value={unidade} onValueChange={(v) => setUnidade(v as UnidadeMedida)}>
                  <SelectTrigger className="text-xs">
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

            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label className="text-xs font-semibold">Quantidade em Estoque</Label>
                <Input type="number" step="0.1" placeholder="Ex: 50" value={quantidade} onChange={(e) => setQuantidade(e.target.value)} />
              </div>

              <div>
                <Label className="text-xs font-semibold">Estoque Mínimo (Alerta)</Label>
                <Input type="number" step="0.1" placeholder="Ex: 10" value={estoqueMinimo} onChange={(e) => setEstoqueMinimo(e.target.value)} />
              </div>
            </div>
          </div>

          <DialogFooter className="flex justify-end gap-2 pt-3 border-t">
            <Button variant="outline" onClick={() => setDialogOpen(false)}>
              Cancelar
            </Button>
            <Button onClick={handleSave} className="bg-emerald-600 hover:bg-emerald-700 text-white">
              {editingProduto ? "Salvar Alterações" : "Cadastrar Produto"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
