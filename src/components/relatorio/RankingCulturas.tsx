import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { SprayCan } from "lucide-react";

interface CulturaData {
	total: number;
	concluidas: number;
	nome: string;
	cor: string;
}

interface Props {
	culturas: CulturaData[];
}

export function RankingCulturas({ culturas }: Props) {
	return (
		<Card className="rounded-2xl">
			<CardHeader className="pb-2">
				<CardTitle className="text-base font-semibold">
					Ranking de Culturas
				</CardTitle>
			</CardHeader>
			<CardContent className="space-y-4">
				{culturas.map((c, idx) => {
					const pct =
						c.total > 0 ? Math.round((c.concluidas / c.total) * 100) : 0;
					return (
						<div key={idx} className="ranking-item">
							<div className="ranking-item__header">
								<div
									className="ranking-item__avatar"
									style={{
										backgroundColor: c.cor,
									}}
								>
									<SprayCan className="h-4 w-4 text-white" />
								</div>
								<span className="ranking-item__name">
									{c.nome}
								</span>
								<span className="ranking-item__pct">
									{pct}%
								</span>
							</div>
							<div className="ranking-item__bar-track">
								<div
									className="ranking-item__bar-fill"
									style={{
										width: `${pct}%`,
										backgroundColor: c.cor,
									}}
								/>
							</div>
							<div className="ranking-item__stats">
								<span>{c.concluidas} concluídas</span>
								<span>
									{c.total - c.concluidas} pendentes
								</span>
								<span>{c.total} total</span>
							</div>
						</div>
					);
				})}
			</CardContent>
		</Card>
	);
}
