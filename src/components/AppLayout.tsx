import { Outlet, useLocation, useNavigate } from "react-router-dom";
import { CalendarDays, Leaf, ListChecks, SprayCan, BarChart3, LogOut, MapPin } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";

const tabs = [
  { path: "/", label: "Calendário", icon: CalendarDays },
  { path: "/areas", label: "Áreas", icon: MapPin },
  { path: "/culturas", label: "Culturas", icon: Leaf },
  { path: "/historico", label: "Histórico", icon: ListChecks },
  { path: "/relatorios", label: "Relatórios", icon: BarChart3 },
];

export default function AppLayout() {
  const location = useLocation();
  const navigate = useNavigate();
  const { signOut } = useAuth();

  return (
    <div className="min-h-screen flex flex-col max-w-lg mx-auto">
      <header className="gradient-header px-4 py-4 flex items-center gap-2 shadow-md">
        <SprayCan className="h-6 w-6 text-primary-foreground" />
        <h1 className="text-lg font-bold text-primary-foreground flex-1">AgroPulveriza</h1>
        <Button variant="ghost" size="icon" onClick={signOut} className="text-primary-foreground hover:bg-primary-foreground/10">
          <LogOut className="h-5 w-5" />
        </Button>
      </header>

      <main className="flex-1 p-4 pb-20 overflow-y-auto">
        <Outlet />
      </main>

      <nav className="fixed bottom-0 left-0 right-0 bg-card border-t border-border shadow-lg">
        <div className="max-w-lg mx-auto flex">
          {tabs.map(tab => {
            const active = location.pathname === tab.path;
            return (
              <button
                key={tab.path}
                onClick={() => navigate(tab.path)}
                className={`flex-1 flex flex-col items-center gap-1 py-3 transition-colors ${
                  active ? "text-primary" : "text-muted-foreground"
                }`}
              >
                <tab.icon className="h-5 w-5" />
                <span className="text-xs font-semibold">{tab.label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
