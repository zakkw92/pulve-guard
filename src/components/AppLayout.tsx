import { Outlet, useLocation, useNavigate } from "react-router-dom";
import { CalendarDays, Leaf, ListChecks, SprayCan, BarChart3, LogOut, MapPin } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/use-auth.hook";
import "../styles/AppLayout.css";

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
    <div className="box_main">
      <header className="gradient-header box_header">
        <SprayCan className="header-icon" />
        <h1 className="header-title">Pulve Guard</h1>
        <Button variant="ghost" size="icon" onClick={signOut} className="header-logout">
          <LogOut className="header-icon" />
        </Button>
      </header>

      <main>
        <Outlet />
      </main>

      <nav className="bottom-nav">
        <div>
          {tabs.map(tab => {
            const active = location.pathname === tab.path;
            return (
              <button
                key={tab.path}
                onClick={() => navigate(tab.path)}
                className={`nav-tab ${active ? "nav-tab--active" : ""}`}
              >
                <tab.icon className="nav-tab-icon" />
                <span className="nav-tab-label">{tab.label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
