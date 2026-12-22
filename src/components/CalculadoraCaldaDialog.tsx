import {
	Sheet,
	SheetContent,
	SheetHeader,
	SheetTitle,
	SheetDescription,
} from "@/components/ui/sheet";
import { Calculator } from "lucide-react";
import {
	CalculadoraCaldaPanel,
	type CalculadoraApplyPayload,
} from "@/components/CalculadoraCaldaPanel";

interface CalculadoraCaldaDialogProps {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	onApplyResults?: (data: CalculadoraApplyPayload) => void;
}

export function CalculadoraCaldaDialog({
	open,
	onOpenChange,
	onApplyResults,
}: CalculadoraCaldaDialogProps) {
	return (
		<Sheet open={open} onOpenChange={onOpenChange}>
			<SheetContent
				side="right"
				className="w-full sm:max-w-lg p-0 flex flex-col bg-card border-l border-border"
			>
				<SheetHeader className="px-6 py-4 border-b border-border text-left">
					<SheetTitle className="flex items-center gap-2 text-lg font-bold text-foreground">
						<Calculator className="h-5 w-5 text-primary" aria-hidden="true" />
						Calculadora de calda
					</SheetTitle>
					<SheetDescription>
						Calcule água, abastecimentos e dosagem exata da saideira.
					</SheetDescription>
				</SheetHeader>

				<CalculadoraCaldaPanel
					onApplyResults={onApplyResults}
					onClose={() => onOpenChange(false)}
				/>
			</SheetContent>
		</Sheet>
	);
}
