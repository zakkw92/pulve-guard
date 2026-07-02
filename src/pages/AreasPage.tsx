import { useState, useEffect, useCallback } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Plus, Trash2, MapPin, Link, ChevronDown, ChevronUp, Leaf } from "lucide-react";
import {
	getAreas, addArea, deleteArea,
	getAreaCulturas, addAreaCultura, deleteAreaCultura,
	getCulturas, type Area, type Cultura, type AreaCultura,
} from "@/lib/db";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import "../styles/pages.css";
import "../styles/AreasPage.css";

export default function AreasPage() {
	const [areas, setAreas] = useState<Area[]>([]);
	const [culturas, setCulturas] = useState<Cultura[]>([]);
	const [nome, setNome] = useState("");
	const [dialogOpen, setDialogOpen] = useState(false);
	const [loading, setLoading] = useState(true);
	const [expandedArea, setExpandedArea] = useState<string | null>(null);
	const [areaCulturas, setAreaCulturas] = useState<Record<string, (AreaCultura & { cultura: Cultura })[]>>({});
	const [vincularOpen, setVincularOpen] = useState(false);
	const [vincularAreaId, setVincularAreaId] = useState("");
	const [selectedCultura, setSelectedCultura] = useState("");
	const [selectedAno, setSelectedAno] = useState(new Date().getFullYear().toString());

	const load = useCallback(async () => {
		try {
			const [a, c] = await Promise.all([getAreas(), getCulturas()]);
			setAreas(a);
			setCulturas(c);
		} catch {
			toast.error("Erro ao carregar áreas");
		} finally {
			setLoading(false);
		}
	}, []);

	useEffect(() => { load(); }, [load]);

	const loadAreaCulturas = async (areaId: string) => {
		try {
			const data = await getAreaCulturas(areaId);
			setAreaCulturas((prev) => ({ ...prev, [areaId]: data }));
		} catch {
			toast.error("Erro ao carregar culturas da área");
		}
	};

	const toggleExpand = (areaId: string) => {
		if (expandedArea === areaId) {
			setExpandedArea(null);
		} else {
			setExpandedArea(areaId);
			if (!areaCulturas[areaId]) loadAreaCulturas(areaId);
		}
	};

	const handleAdd = async () => {
		if (!nome.trim()) return;
		try {
			await addArea(nome.trim());
			setNome(""); setDialogOpen(false); load();
		} catch { toast.error("Erro ao cadastrar"); }
	};

	const handleDelete = async (id: string) => {
		try { await deleteArea(id); load(); }
		catch { toast.error("Erro ao deletar"); }
	};

	const handleVincular = async () => {
		if (!selectedCultura || !selectedAno) return;
		try {
			await addAreaCultura({ area_id: vincularAreaId, cultura_id: selectedCultura, ano: parseInt(selectedAno) });
			setVincularOpen(false); setSelectedCultura("");
			loadAreaCulturas(vincularAreaId);
			toast.success("Cultura vinculada!");
		} catch { toast.error("Erro ao vincular (já existe para este ano?)"); }
	};

	const handleDesvincular = async (id: string, areaId: string) => {
		try { await deleteAreaCultura(id); loadAreaCulturas(areaId); }
		catch { toast.error("Erro ao desvincular"); }
	};

	const currentYear = new Date().getFullYear();
	const anos = Array.from({ length: 20 }, (_, i) => (currentYear - i).toString());

	if (loading) {
		return <div className="page-loading"><div className="page-loading__spinner" /></div>;
	}

	return (
		<div className="space-y-6">
			{/* Hero */}
			<div className="areas-hero">
				<div>
					<h2 className="areas-hero__title">Áreas</h2>
					<p className="areas-hero__subtitle">
						{areas.length} área{areas.length !== 1 ? "s" : ""} cadastrada{areas.length !== 1 ? "s" : ""}
					</p>
				</div>
				<Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
					<DialogTrigger asChild>
						<Button className="areas-hero__btn">
							<Plus className="h-4 w-4" />
							Nova Área
						</Button>
					</DialogTrigger>
					<DialogContent>
						<DialogHeader><DialogTitle>Nova Área</DialogTitle></DialogHeader>
						<div className="space-y-4">
							<div>
								<Label>Nome da área</Label>
								<Input
									placeholder="Ex: Talhão 1, Pivô Central..."
									value={nome}
									onChange={(e) => setNome(e.target.value)}
									maxLength={100}
									className="mt-1.5"
								/>
							</div>
							<Button onClick={handleAdd} className="w-full" disabled={!nome.trim()}>
								Cadastrar Área
							</Button>
						</div>
					</DialogContent>
				</Dialog>
			</div>

			{/* Lista */}
			{areas.length === 0 ? (
				<Card className="rounded-2xl">
					<CardContent className="areas-empty">
						<div className="areas-empty__icon-wrap">
							<MapPin className="areas-empty__icon" />
						</div>
						<p className="areas-empty__title">Nenhuma área cadastrada</p>
						<p className="areas-empty__sub">Cadastre suas áreas e vincule culturas a elas</p>
						<Button onClick={() => setDialogOpen(true)} className="gap-2 mt-2">
							<Plus className="h-4 w-4" />
							Cadastrar primeira área
						</Button>
					</CardContent>
				</Card>
			) : (
				<div className="space-y-3">
					{areas.map((area) => {
						const isExpanded = expandedArea === area.id;
						const vinculadas = areaCulturas[area.id] ?? [];
						return (
							<Card key={area.id} className="area-card">
								<CardContent className="area-card__content">
									{/* Header do card */}
									<button className="area-card__header" onClick={() => toggleExpand(area.id)}>
										<div className="area-card__avatar">
											<MapPin className="h-5 w-5 text-white" />
										</div>
										<div className="area-card__info">
											<p className="area-card__name">{area.nome}</p>
											<p className="area-card__sub">
												{areaCulturas[area.id]
													? `${vinculadas.length} cultura${vinculadas.length !== 1 ? "s" : ""} vinculada${vinculadas.length !== 1 ? "s" : ""}`
													: "Toque para ver culturas"}
											</p>
										</div>
										<div className="area-card__actions">
											{isExpanded ? <ChevronUp className="h-4 w-4 text-muted-foreground" /> : <ChevronDown className="h-4 w-4 text-muted-foreground" />}
										</div>
									</button>

									{/* Culturas vinculadas */}
									{isExpanded && (
										<div className="area-culturas">
											{vinculadas.length === 0 ? (
												<p className="area-culturas__empty">Nenhuma cultura vinculada ainda.</p>
											) : (
												vinculadas.map((ac) => (
													<div key={ac.id} className="area-cultura-item">
														<div className="area-cultura-item__avatar" style={{ backgroundColor: ac.cultura.cor }}>
															<Leaf className="h-3.5 w-3.5 text-white" />
														</div>
														<span className="area-cultura-item__name">{ac.cultura.nome}</span>
														<span className="area-cultura-item__year">{ac.ano}</span>
														<button
															className="area-cultura-item__delete"
															onClick={() => handleDesvincular(ac.id, area.id)}
														>
															<Trash2 className="h-3.5 w-3.5" />
														</button>
													</div>
												))
											)}

											<div className="area-culturas__footer">
												<Button
													variant="ghost"
													size="sm"
													className="area-vincular-btn"
													onClick={() => { setVincularAreaId(area.id); setVincularOpen(true); }}
												>
													<Link className="h-3.5 w-3.5" />
													Vincular uma cultura
												</Button>
												<button className="area-card__delete" onClick={() => handleDelete(area.id)}>
													<Trash2 className="h-4 w-4" />
												</button>
											</div>
										</div>
									)}
								</CardContent>
							</Card>
						);
					})}
				</div>
			)}

			{/* Dialog vincular */}
			<Dialog open={vincularOpen} onOpenChange={setVincularOpen}>
				<DialogContent>
					<DialogHeader><DialogTitle>Vincular Cultura</DialogTitle></DialogHeader>
					<div className="space-y-4">
						<div>
							<Label>Cultura</Label>
							<Select value={selectedCultura} onValueChange={setSelectedCultura}>
								<SelectTrigger className="mt-1.5">
									<SelectValue placeholder="Selecione..." />
								</SelectTrigger>
								<SelectContent>
									{culturas.map((c) => (
										<SelectItem key={c.id} value={c.id}>
											<div className="cultura-option">
												<div className="cultura-option__dot" style={{ backgroundColor: c.cor }} />
												{c.nome}
											</div>
										</SelectItem>
									))}
								</SelectContent>
							</Select>
						</div>
						<div>
							<Label>Ano</Label>
							<Select value={selectedAno} onValueChange={setSelectedAno}>
								<SelectTrigger className="mt-1.5"><SelectValue /></SelectTrigger>
								<SelectContent>
									{anos.map((a) => <SelectItem key={a} value={a}>{a}</SelectItem>)}
								</SelectContent>
							</Select>
						</div>
						<Button onClick={handleVincular} className="w-full" disabled={!selectedCultura}>
							Vincular
						</Button>
					</div>
				</DialogContent>
			</Dialog>
		</div>
	);
}
