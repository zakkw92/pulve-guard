import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";

interface Props {
	icon: React.ElementType;
	label: string;
	value: string | number;
	color: "primary" | "success" | "warning" | "info";
	progress?: number;
}

export function StatCard({ icon: Icon, label, value, color, progress }: Props) {
	return (
		<Card className="stat-card">
			<CardContent className="stat-card__content">
				<div className="stat-card__row">
					<span className="stat-card__label">{label}</span>
					<div
						className={cn(
							"stat-card__icon-wrap",
							`stat-card__icon-wrap--${color}`,
						)}
					>
						<Icon className="h-4 w-4" aria-hidden="true" />
					</div>
				</div>
				<p className="stat-card__value">{value}</p>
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
