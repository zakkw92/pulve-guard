import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import {
	Popover,
	PopoverContent,
	PopoverTrigger,
} from "@/components/ui/popover";
import { CalendarIcon, FileText } from "lucide-react";
import {
	format,
	subDays,
	startOfMonth,
	endOfMonth,
	startOfYear,
	isSameDay,
} from "date-fns";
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
	const hoje = new Date();
	const presets = [
		{ id: "7d", label: "7 dias", start: subDays(hoje, 6), end: hoje },
		{ id: "30d", label: "30 dias", start: subDays(hoje, 29), end: hoje },
		{
			id: "mes",
			label: "Este mês",
			start: startOfMonth(hoje),
			end: endOfMonth(hoje),
		},
		{ id: "ano", label: "Este ano", start: startOfYear(hoje), end: hoje },
	];

	return (
		<section className="relatorio-hero" aria-label="Filtros do relatório">
			<div className="relatorio-hero__top">
				<div className="min-w-0">
					<h2 className="relatorio-hero__title">Relatórios de Operações</h2>
					<p className="relatorio-hero__subtitle">
						Período de {format(startDate, "dd/MM/yyyy")} a{" "}
						{format(endDate, "dd/MM/yyyy")}
					</p>
				</div>
				<Button
					type="button"
					className="relatorio-pdf-btn"
					onClick={onDownloadPDF}
				>
					<FileText className="h-4 w-4" aria-hidden="true" />
					Exportar PDF
				</Button>
			</div>

			<div className="relatorio-hero__controls">
				<div className="relatorio-hero__presets" role="group" aria-label="Atalhos de período">
					{presets.map((preset) => {
						const active =
							isSameDay(startDate, preset.start) &&
							isSameDay(endDate, preset.end);
						return (
							<button
								key={preset.id}
								type="button"
								onClick={() => {
									onStartDateChange(preset.start);
									onEndDateChange(preset.end);
								}}
								className={`relatorio-preset-btn ${active ? "relatorio-preset-btn--active" : ""}`}
							>
								{preset.label}
							</button>
						);
					})}
				</div>

				<div className="relatorio-hero__pickers">
					<DatePicker
						label="De"
						date={startDate}
						onSelect={onStartDateChange}
					/>
					<span className="relatorio-hero__sep" aria-hidden="true">
						a
					</span>
					<DatePicker
						label="Até"
						date={endDate}
						onSelect={onEndDateChange}
					/>
				</div>
			</div>
		</section>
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
				<Button variant="outline" size="sm" className="date-picker-btn">
					<CalendarIcon className="h-4 w-4" aria-hidden="true" />
					<span className="date-picker-btn__label">{label}</span>
					<span>{format(date, "dd/MM/yyyy")}</span>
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
