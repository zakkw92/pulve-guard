import { Outlet, useLocation, useNavigate } from "react-router-dom";
import {
  CalendarDays,
  Leaf,
  ListChecks,
  BarChart3,
  LogOut,
  MapPin,
  Package,
  Sun,
  Contrast,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/use-auth.hook";
import { useFieldMode } from "@/hooks/useFieldMode";
import { CookieConsentBanner } from "@/components/CookieConsentBanner";
import { OfflineStatusBar } from "@/components/OfflineStatusBar";
import "@/styles/AppLayout.css";

const tabs = [
  { path: "/", label: "Calendário", icon: CalendarDays },
  { path: "/areas", label: "Áreas", icon: MapPin },
  { path: "/culturas", label: "Culturas", icon: Leaf },
  { path: "/estoque", label: "Estoque", icon: Package },
  { path: "/historico", label: "Histórico", icon: ListChecks },
  { path: "/relatorios", label: "Relatórios", icon: BarChart3 },
];

export default function AppLayout() {
  const location = useLocation();
  const navigate = useNavigate();
  const { signOut } = useAuth();
  const { fieldMode, toggleFieldMode } = useFieldMode();

  return (
    <div className="box_main">
      <header className="box_header">
        <div className="header-inner">
          <div className="header-brand">
            <div className="header-logo">
              <img
                src="/Logo.png"
                alt="Pulve Guard Logo"
                width="40"
                height="40"
                loading="eager"
                decoding="async"
                className="h-full w-full object-contain"
              />
            </div>
            <div className="min-w-0">
              <h1 className="header-title">Pulve Guard</h1>
              <p className="header-subtitle">Controle de pulverização</p>
            </div>
          </div>

          <div className="header-actions">
            <button
              type="button"
              onClick={toggleFieldMode}
              aria-pressed={fieldMode}
              title={
                fieldMode
                  ? "Desativar Modo Campo (alto contraste)"
                  : "Ativar Modo Campo (alto contraste sob sol forte)"
              }
              className={`header-field-toggle ${fieldMode ? "header-field-toggle--active" : ""}`}
            >
              {fieldMode ? (
                <Contrast className="h-4 w-4 shrink-0" aria-hidden="true" />
              ) : (
                <Sun className="h-4 w-4 shrink-0" aria-hidden="true" />
              )}
              <span className="hidden sm:inline">
                {fieldMode ? "Modo Campo ativo" : "Modo Campo"}
              </span>
            </button>

            <Button
              variant="ghost"
              size="icon"
              onClick={signOut}
              className="header-logout"
              aria-label="Sair da conta"
            >
              <LogOut className="h-5 w-5" aria-hidden="true" />
            </Button>
          </div>
        </div>
      </header>

      <OfflineStatusBar />

      <main>
        <div className="main-container">
          <Outlet />
        </div>
      </main>

      <CookieConsentBanner />

      <nav className="bottom-nav" aria-label="Navegação principal">
        <div>
          {tabs.map((tab) => {
            const active = location.pathname === tab.path;
            return (
              <button
                key={tab.path}
                type="button"
                onClick={() => navigate(tab.path)}
                aria-current={active ? "page" : undefined}
                className={`nav-tab ${active ? "nav-tab--active" : ""}`}
              >
                <tab.icon className="nav-tab-icon" aria-hidden="true" />
                <span className="nav-tab-label">{tab.label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
