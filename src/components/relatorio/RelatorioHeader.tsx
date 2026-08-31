import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import {
	Popover,
	PopoverContent,
	PopoverTrigger,
} from "@/components/ui/popover";
import { CalendarIcon, FileText } from "lucide-react";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { cn } from "@/lib/utils";

interface Props {
	startDate: Date;
	endDate: Date;
	onStartDateChange: (date: Date) => void;
	onEndDateChange: (date: Date) => void;
	onDownloadPDF: () => void;
}

export function RelatorioHeader({
	startDate,
	endDate,
	onStartDateChange,
	onEndDateChange,
	onDownloadPDF,
}: Props) {
	return (
		<div className="relatorio-hero">
			<div>
				<h2 className="relatorio-hero__title">Relatórios</h2>
				<p className="relatorio-hero__subtitle">
					Visão geral das operações agrícolas
				</p>
			</div>
			<div className="relatorio-hero__pickers flex flex-wrap items-center gap-2">
				<DatePicker
					label="De"
					date={startDate}
					onSelect={onStartDateChange}
				/>
				<span className="relatorio-hero__arrow">→</span>
				<DatePicker
					label="Até"
					date={endDate}
					onSelect={onEndDateChange}
				/>
				<Button
					variant="outline"
					className="bg-white/15 hover:bg-white/25 text-white border-white/30 gap-2 font-semibold transition-all"
					onClick={onDownloadPDF}
				>
					<FileText className="h-4 w-4 text-white" />
					Baixar PDF
				</Button>
			</div>
		</div>
	);
}

function DatePicker({
	label,
	date,
	onSelect,
}: {
	label: string;
	date: Date;
	onSelect: (d: Date) => void;
}) {
	return (
		<Popover>
			<PopoverTrigger asChild>
				<Button
					variant="outline"
					className="date-picker-btn text-white"
				>
					<CalendarIcon className="h-4 w-4 text-white" />
					<span className="date-picker-btn__label text-white">
						{label}:
					</span>
					{format(date, "dd/MM/yyyy")}
				</Button>
			</PopoverTrigger>
			<PopoverContent className="w-auto p-0" align="start">
				<Calendar
					mode="single"
					selected={date}
					onSelect={(d) => d && onSelect(d)}
					locale={ptBR}
					initialFocus
					className={cn("p-3 pointer-events-auto")}
				/>
			</PopoverContent>
		</Popover>
	);
}
