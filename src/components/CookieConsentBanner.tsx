import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { ShieldCheck, Cookie } from "lucide-react";
import { TermosPrivacidadeDialog } from "@/components/TermosPrivacidadeDialog";

const CONSENT_KEY = "pulveguard_lgpd_consent_v1";

export function CookieConsentBanner() {
  const [showBanner, setShowBanner] = useState(false);
  const [termsOpen, setTermsOpen] = useState(false);

  useEffect(() => {
    const consent = localStorage.getItem(CONSENT_KEY);
    if (!consent) {
      setShowBanner(true);
    }
  }, []);

  const handleAccept = () => {
    localStorage.setItem(CONSENT_KEY, "granted_" + new Date().toISOString());
    setShowBanner(false);
  };

  if (!showBanner) return null;

  return (
    <>
      <div className="fixed bottom-16 md:bottom-6 left-4 right-4 max-w-3xl mx-auto z-50 animate-in fade-in slide-in-from-bottom-5 duration-300">
        <div className="bg-card/95 backdrop-blur-md border border-emerald-800/30 shadow-2xl rounded-2xl p-4 md:p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="h-10 w-10 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <h4 className="text-sm font-bold text-foreground flex items-center gap-1.5">
                Privacidade & Cookies (LGPD)
              </h4>
              <p className="text-xs text-muted-foreground mt-0.5 max-w-xl leading-relaxed">
                Utilizamos cookies e geolocalização exclusivamente para personalizar a previsão do tempo agrícola e otimizar a baixa de estoque, conforme a LGPD.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 self-end sm:self-center shrink-0 w-full sm:w-auto">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setTermsOpen(true)}
              className="text-xs h-9 font-medium border-muted-foreground/20 hover:bg-muted flex-1 sm:flex-none"
            >
              Termos
            </Button>
            <Button
              size="sm"
              onClick={handleAccept}
              className="text-xs h-9 font-semibold bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm flex-1 sm:flex-none"
            >
              Aceitar e Continuar
            </Button>
          </div>
        </div>
      </div>

      <TermosPrivacidadeDialog open={termsOpen} onOpenChange={setTermsOpen} />
    </>
  );
}
