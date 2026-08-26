import { Card, CardContent } from "@/components/ui/card";
import { BarChart3 } from "lucide-react";

export function EmptyState() {
	return (
		<Card className="p-2 rounded-2xl">
			<CardContent className="empty-state">
				<div className="empty-state__icon-wrap">
					<BarChart3 className="empty-state__icon" />
				</div>
				<p className="empty-state__title">Nenhum dado encontrado</p>
				<p className="empty-state__sub">
					Não existem pulverizações registradas para o período
					selecionado.
				</p>
			</CardContent>
		</Card>
	);
}
