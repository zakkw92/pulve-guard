import { Card, CardContent } from "@/components/ui/card";

interface Props {
	icon?: React.ElementType;
	label: string;
	value: string | number;
	color: "primary" | "success" | "warning" | "info";
	progress?: number;
}

export function StatCard({ label, value, color, progress }: Props) {
	return (
		<Card className="stat-card">
			<CardContent className="stat-card__content">
				<span className="stat-card__label">{label}</span>
				<p className={`stat-card__value stat-card__value--${color} font-data`}>
					{value}
				</p>
				{typeof progress === "number" && (
					<div className="stat-card__bar" aria-hidden="true">
						<div
							className="stat-card__bar-fill"
							style={{ width: `${Math.max(0, Math.min(100, progress))}%` }}
						/>
					</div>
				)}
			</CardContent>
		</Card>
	);
}
