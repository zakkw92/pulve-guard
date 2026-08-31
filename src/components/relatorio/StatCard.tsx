import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";

interface Props {
	icon: React.ElementType;
	label: string;
	value: string | number;
	color: "primary" | "success" | "warning" | "info";
}

export function StatCard({ icon: Icon, label, value, color }: Props) {
	return (
		<Card className="rounded-2xl shadow-sm hover:shadow-lg transition-all">
			<CardContent className="stat-card__content">
				<div
					className={cn(
						"stat-card__icon-wrap",
						`stat-card__icon-wrap--${color}`,
					)}
				>
					<Icon className="h-5 w-5" />
				</div>
				<p className="stat-card__value">{value}</p>
				<p className="stat-card__label">{label}</p>
			</CardContent>
		</Card>
	);
}
