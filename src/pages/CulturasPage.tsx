import { useState, useEffect, useCallback } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Plus, Trash2, Leaf } from "lucide-react";
import { getCulturas, addCultura, deleteCultura, type Cultura } from "@/lib/db";
import {
	Dialog,
	DialogContent,
	DialogHeader,
	DialogTitle,
	DialogTrigger,
} from "@/components/ui/dialog";
import { toast } from "sonner";
import "../styles/pages.css";
import "../styles/CulturasPage.css";

const CORES_OPCOES = [
	"#1B5E20",
	"#2E7D32",
	"#388E3C",
	"#43A047",
	"#1565C0",
	"#0277BD",
	"#00838F",
	"#E65100",
	"#BF360C",
	"#4E342E",
	"#6A1B9A",
	"#AD1457",
	"#C62828",
];

export default function CulturasPage() {
	const [culturas, setCulturas] = useState<Cultura[]>([]);
	const [nome, setNome] = useState("");
	const [cor, setCor] = useState(CORES_OPCOES[0]);
	const [dialogOpen, setDialogOpen] = useState(false);
	const [loading, setLoading] = useState(true);

	const load = useCallback(async () => {
		try {
			setCulturas(await getCulturas());
		} catch {
			toast.error("Erro ao carregar culturas");
		} finally {
			setLoading(false);
		}
	}, []);

	useEffect(() => {
		load();
	}, [load]);

	const handleAdd = async () => {
		if (!nome.trim()) return;
		try {
			await addCultura(nome.trim(), cor);
			setNome("");
			setCor(CORES_OPCOES[0]);
			setDialogOpen(false);
			load();
		} catch {
			toast.error("Erro ao cadastrar");
		}
	};

	const handleDelete = async (id: string) => {
		try {
			await deleteCultura(id);
			load();
		} catch {
			toast.error("Erro ao deletar");
		}
	};

	if (loading) {
		return (
			<div className="page-loading">
				<div className="page-loading__spinner" />
			</div>
		);
	}

	return (
		<div className="space-y-6">
			{/* Hero */}
			<div className="culturas-hero">
				<div>
					<h2 className="culturas-hero__title">Culturas</h2>
					<p className="culturas-hero__subtitle">
						{culturas.length} cultura
						{culturas.length !== 1 ? "s" : ""} cadastrada
						{culturas.length !== 1 ? "s" : ""}
					</p>
				</div>
				<Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
					<DialogTrigger asChild>
						<Button className="culturas-hero__btn">
							<Plus className="h-4 w-4" />
							Nova Cultura
						</Button>
					</DialogTrigger>
					<DialogContent>
						<DialogHeader>
							<DialogTitle>Nova Cultura</DialogTitle>
						</DialogHeader>
						<div className="space-y-5">
							{/* Preview */}
							<div className="cultura-preview">
								<div
									className="cultura-preview__bar"
									style={{ backgroundColor: cor }}
								/>
								<div className="cultura-preview__body">
									<div
										className="cultura-preview__avatar"
										style={{ backgroundColor: cor }}
									>
										<Leaf className="h-5 w-5 text-white" />
									</div>
									<p className="cultura-preview__name">
										{nome || "Nome da cultura"}
									</p>
								</div>
							</div>

							<div>
								<Label>Nome da cultura</Label>
								<Input
									placeholder="Ex: Soja, Milho, Café..."
									value={nome}
									onChange={(e) => setNome(e.target.value)}
									maxLength={100}
									className="mt-1.5"
								/>
							</div>

							<div>
								<Label>Cor</Label>
								<div className="cor-picker">
									{CORES_OPCOES.map((c) => (
										<button
											key={c}
											className={`cor-picker__option ${cor === c ? "cor-picker__option--selected" : "cor-picker__option--unselected"}`}
											style={{ backgroundColor: c }}
											onClick={() => setCor(c)}
										/>
									))}
								</div>
							</div>

							<Button
								onClick={handleAdd}
								className="w-full"
								disabled={!nome.trim()}
							>
								Cadastrar Cultura
							</Button>
						</div>
					</DialogContent>
				</Dialog>
			</div>

			{/* Lista */}
			{culturas.length === 0 ? (
				<Card className="rounded-2xl">
					<CardContent className="culturas-empty">
						<div className="culturas-empty__icon-wrap">
							<Leaf className="culturas-empty__icon" />
						</div>
						<p className="culturas-empty__title">
							Nenhuma cultura cadastrada
						</p>
						<p className="culturas-empty__sub">
							Cadastre suas culturas para começar a agendar
							pulverizações
						</p>
						<Button
							onClick={() => setDialogOpen(true)}
							className="gap-2 mt-2"
						>
							<Plus className="h-4 w-4" />
							Cadastrar primeira cultura
						</Button>
					</CardContent>
				</Card>
			) : (
				<div className="culturas-grid">
					{culturas.map((c) => (
						<Card key={c.id} className="cultura-card">
							<div className="cultura-card__bar" style={{ backgroundColor: c.cor }} />
							<CardContent className="cultura-card__content">
								<div className="cultura-card__avatar" style={{ backgroundColor: c.cor }}>
									<Leaf className="h-5 w-5 text-white" />
								</div>
								<p className="cultura-card__name">{c.nome}</p>
								<button className="cultura-card__delete" onClick={() => handleDelete(c.id)}>
									<Trash2 className="h-4 w-4" />
								</button>
							</CardContent>
						</Card>
					))}
				</div>
			)}
		</div>
	);
}
