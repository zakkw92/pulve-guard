import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { CloudSun } from "lucide-react";
import { WeatherCard } from "./WeatherCard";

export function WeatherDialog() {
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="outline" className="gap-2 bg-card">
          <CloudSun className="h-4 w-4 text-primary" />
          Previsão do Tempo
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md bg-background border">
        <DialogHeader>
          <DialogTitle>Condições Climáticas</DialogTitle>
        </DialogHeader>
        <div className="mt-2">
          <WeatherCard />
        </div>
      </DialogContent>
    </Dialog>
  );
}