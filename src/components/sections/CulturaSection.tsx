import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Leaf } from "lucide-react";
import { type Cultura } from "@/lib/db";
import "../../styles/components/NovaIrrigacaoDialog.css";

interface Props {
	culturaId: string;
	onCulturaChange: (id: string) => void;
	culturas: Cultura[];
	loading: boolean;
	onGoToCulturas: () => void;
}

export function CulturaSection({
	culturaId,
	onCulturaChange,
	culturas,
	loading,
	onGoToCulturas,
}: Props) {
	if (loading) {
		return (
			<div className="dialog-section">
				<p className="dialog-section__title">Cultura</p>
				<div className="dialog-loading">
					<div className="dialog-loading__spinner" />
					Carregando culturas...
				</div>
			</div>
		);
	}

	if (culturas.length === 0) {
		return (
			<div className="dialog-section">
				<p className="dialog-section__title">Cultura</p>
				<div className="dialog-empty-culturas">
					<Leaf className="dialog-empty-culturas__icon" />
					<div>
						<p className="dialog-empty-culturas__title">
							Nenhuma cultura cadastrada
						</p>
						<p className="dialog-empty-culturas__sub">
							Você precisa cadastrar uma cultura antes de agendar uma pulverização.
						</p>
					</div>
					<button
						onClick={onGoToCulturas}
						className="dialog-empty-culturas__link"
					>
						Ir para Culturas →
					</button>
				</div>
			</div>
		);
	}

	return (
		<div className="dialog-section">
			<p className="dialog-section__title">Cultura</p>
			<Select value={culturaId} onValueChange={onCulturaChange}>
				<SelectTrigger>
					<SelectValue placeholder="Selecione a cultura" />
				</SelectTrigger>
				<SelectContent>
					{culturas.map((c) => (
						<SelectItem key={c.id} value={c.id}>
							<div className="dialog-cultura-option">
								<div
									className="dialog-cultura-option__dot"
									style={{ backgroundColor: c.cor }}
								/>
								{c.nome}
							</div>
						</SelectItem>
					))}
				</SelectContent>
			</Select>
		</div>
	);
}
