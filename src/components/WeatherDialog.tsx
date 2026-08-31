import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { CloudSun } from "lucide-react";
import { WeatherCard } from "./WeatherCard";

interface WeatherDialogProps {
  className?: string;
}

export function WeatherDialog({ className }: WeatherDialogProps) {
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button
          variant="outline"
          className={`gap-2 bg-white/15 hover:bg-white/25 border-white/30 text-white hover:text-white font-semibold transition-all shadow-sm ${className || ""}`}
        >
          <CloudSun className="h-4 w-4 text-white animate-pulse" />
          Previsão do Tempo
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md bg-zinc-950 border-zinc-800 text-white">
        <DialogHeader>
          <DialogTitle className="text-white flex items-center gap-2 font-bold">
            <CloudSun className="h-5 w-5 text-amber-400" />
            Condições Climáticas
          </DialogTitle>
        </DialogHeader>
        <div className="mt-2">
          <WeatherCard forceWhiteText={true} />
        </div>
      </DialogContent>
    </Dialog>
  );
}


