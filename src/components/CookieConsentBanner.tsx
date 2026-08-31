import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { ShieldCheck } from "lucide-react";
import { TermosPrivacidadeDialog } from "@/components/TermosPrivacidadeDialog";
import "../styles/CookieConsentBanner.css";

const CONSENT_KEY = import.meta.env.VITE_CONSENT_KEY;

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
		localStorage.setItem(
			CONSENT_KEY,
			"granted_" + new Date().toISOString(),
		);
		setShowBanner(false);
	};

	if (!showBanner) return null;

	return (
		<>
			<div className="cookie-banner-container">
				<div className="cookie-banner-card">
					<div className="cookie-banner-content">
						<div className="cookie-banner-icon">
							<ShieldCheck className="h-5 w-5" />
						</div>
						<div>
							<h4 className="cookie-banner-title">
								Privacidade & Cookies (LGPD)
							</h4>
							<p className="cookie-banner-description">
								Utilizamos cookies e geolocalização
								exclusivamente para personalizar a previsão do
								tempo agrícola e otimizar a baixa de estoque,
								conforme a LGPD.
							</p>
						</div>
					</div>

					<div className="cookie-banner-buttons">
						<Button
							variant="outline"
							size="sm"
							onClick={() => setTermsOpen(true)}
							className="cookie-banner-btn-terms"
						>
							Termos
						</Button>
						<Button
							size="sm"
							onClick={handleAccept}
							className="cookie-banner-btn-accept"
						>
							Aceitar e Continuar
						</Button>
					</div>
				</div>
			</div>

			<TermosPrivacidadeDialog
				open={termsOpen}
				onOpenChange={setTermsOpen}
			/>
		</>
	);
}
