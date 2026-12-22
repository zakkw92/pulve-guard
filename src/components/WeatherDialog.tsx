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
          size="sm"
          className={`gap-2 bg-card hover:bg-secondary border-border text-foreground font-semibold transition-colors ${className || ""}`}
        >
          <CloudSun className="h-4 w-4 text-primary" aria-hidden="true" />
          Previsão do tempo
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-lg bg-card border-border text-foreground">
        <DialogHeader>
          <DialogTitle className="text-foreground flex items-center gap-2 font-bold">
            <CloudSun className="h-5 w-5 text-primary" aria-hidden="true" />
            Condições climáticas
          </DialogTitle>
        </DialogHeader>
        <div className="mt-2">
          <WeatherCard />
        </div>
      </DialogContent>
    </Dialog>
  );
}
