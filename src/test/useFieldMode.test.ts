import { describe, it, expect, beforeEach } from "vitest";
import { renderHook, act } from "@testing-library/react";
import { useFieldMode } from "../hooks/useFieldMode";

describe("useFieldMode", () => {
	beforeEach(() => {
		window.localStorage.clear();
		document.documentElement.removeAttribute("data-theme");
	});

	it("inicia desativado, alterna atributo data-theme='campo' e persiste no localStorage", () => {
		const { result } = renderHook(() => useFieldMode());
		expect(result.current.fieldMode).toBe(false);
		expect(document.documentElement.getAttribute("data-theme")).toBeNull();

		act(() => {
			result.current.toggleFieldMode();
		});

		expect(result.current.fieldMode).toBe(true);
		expect(document.documentElement.getAttribute("data-theme")).toBe("campo");
		expect(window.localStorage.getItem("pulve-guard:field-mode")).toBe("1");

		act(() => {
			result.current.toggleFieldMode();
		});

		expect(result.current.fieldMode).toBe(false);
		expect(document.documentElement.getAttribute("data-theme")).toBeNull();
		expect(window.localStorage.getItem("pulve-guard:field-mode")).toBe("0");
	});
});
