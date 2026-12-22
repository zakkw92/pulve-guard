import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import "./index.css";

if (import.meta.env.PROD && "serviceWorker" in navigator) {
	window.addEventListener("load", () => {
		navigator.serviceWorker.register("/sw.js").catch(() => {
			// Falha silenciosa em ambientes que bloqueiam SW
		});
	});
}

createRoot(document.getElementById("root")!).render(<App />);
