import { describe, it, expect } from "vitest";
import { validations, ValidationError } from "../lib/validations";

describe("validations", () => {
	it("valida nome de produto corretamente", () => {
		expect(() => validations.validateProdutoNome("Glifosato")).not.toThrow();
		expect(() => validations.validateProdutoNome("A")).toThrow(ValidationError);
		expect(() => validations.validateProdutoNome("   ")).toThrow(ValidationError);
		expect(() => validations.validateProdutoNome("x".repeat(256))).toThrow(ValidationError);
	});

	it("valida quantidade rejeitando negativos e NaN", () => {
		expect(() => validations.validateQuantidade(0)).not.toThrow();
		expect(() => validations.validateQuantidade(12.5)).not.toThrow();
		expect(() => validations.validateQuantidade(-0.1)).toThrow(ValidationError);
		expect(() => validations.validateQuantidade(Number.NaN)).toThrow(ValidationError);
	});

	it("valida categoria e unidade permitidas", () => {
		expect(() => validations.validateCategoria("Herbicida")).not.toThrow();
		expect(() => validations.validateCategoria("Desconhecida")).toThrow(ValidationError);
		expect(() => validations.validateUnidade("L")).not.toThrow();
		expect(() => validations.validateUnidade("ton")).toThrow(ValidationError);
	});

	it("valida conjunto completo de dados de produto", () => {
		expect(() =>
			validations.validateProdutoData("Opera", "Fungicida", 50, "L", 10),
		).not.toThrow();
		expect(() =>
			validations.validateProdutoData("Opera", "Fungicida", -5, "L", 10),
		).toThrow(ValidationError);
	});
});
