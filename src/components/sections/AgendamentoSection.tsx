import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import "../../styles/components/NovaIrrigacaoDialog.css";

interface Props {
	horario: string;
	onHorarioChange: (horario: string) => void;
	observacao: string;
	onObservacaoChange: (observacao: string) => void;
}

export function AgendamentoSection({
	horario,
	onHorarioChange,
	observacao,
	onObservacaoChange,
}: Props) {
	return (
		<div className="dialog-section">
			<p className="dialog-section__title">Agendamento</p>
			<div className="dialog-section__fields">
				<div>
					<Label>Horário</Label>
					<Input
						type="time"
						value={horario}
						onChange={(e) => onHorarioChange(e.target.value)}
					/>
				</div>
				<div>
					<Label>Observação (opcional)</Label>
					<Input
						placeholder="Ex: Condições climáticas favoráveis..."
						value={observacao}
						onChange={(e) => onObservacaoChange(e.target.value)}
						maxLength={200}
					/>
				</div>
			</div>
		</div>
	);
}
