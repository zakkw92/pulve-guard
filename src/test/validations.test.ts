import { describe, it, expect } from "vitest";
import { validations, ValidationError } from "../lib/validations";

describe("validations", () => {
  it("aceita dados válidos de produto", () => {
    expect(() =>
      validations.validateProdutoData("Glifosato 480", "Herbicida", 50, "L", 10),
    ).not.toThrow();
  });

  it("rejeita nome vazio, curto demais ou acima de 255 caracteres", () => {
    expect(() => validations.validateProdutoNome("")).toThrow(ValidationError);
    expect(() => validations.validateProdutoNome(" A ")).toThrow(ValidationError);
    expect(() => validations.validateProdutoNome("a".repeat(256))).toThrow(ValidationError);
  });

  it("rejeita quantidades negativas ou NaN", () => {
    expect(() => validations.validateQuantidade(-0.1)).toThrow(ValidationError);
    expect(() => validations.validateQuantidade(Number.NaN)).toThrow(ValidationError);
    expect(() => validations.validateQuantidade(0)).not.toThrow();
  });

  it("valida categorias e unidades permitidas", () => {
    expect(() => validations.validateCategoria("Fungicida")).not.toThrow();
    expect(() => validations.validateCategoria("Desconhecida")).toThrow(ValidationError);

    expect(() => validations.validateUnidade("mL")).not.toThrow();
    expect(() => validations.validateUnidade("ton")).toThrow(ValidationError);
  });
});
