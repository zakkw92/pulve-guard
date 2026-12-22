import { useState, useEffect, useCallback } from "react";

const FIELD_MODE_KEY = "pulve-guard:field-mode";

function readInitialFieldMode(): boolean {
	if (typeof window === "undefined") return false;
	try {
		return window.localStorage.getItem(FIELD_MODE_KEY) === "1";
	} catch {
		return false;
	}
}

export function useFieldMode() {
	const [fieldMode, setFieldMode] = useState<boolean>(readInitialFieldMode);

	useEffect(() => {
		const root = document.documentElement;
		if (fieldMode) {
			root.setAttribute("data-theme", "campo");
		} else {
			root.removeAttribute("data-theme");
		}
		try {
			window.localStorage.setItem(FIELD_MODE_KEY, fieldMode ? "1" : "0");
		} catch {
			// ignore storage quota/privacy errors
		}
	}, [fieldMode]);

	const toggleFieldMode = useCallback(() => {
		setFieldMode((prev) => !prev);
	}, []);

	return { fieldMode, toggleFieldMode };
}
