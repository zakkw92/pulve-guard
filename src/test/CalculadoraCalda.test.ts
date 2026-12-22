import { describe, it, expect } from "vitest";
import { calcularCalda, calcularCaldaMistura } from "../lib/calculoCalda";

describe("calcularCalda", () => {
  it("deve retornar zeros quando os parâmetros forem inválidos ou nulos", () => {
    const res = calcularCalda({
      areaHa: 0,
      volumePorHectare: 150,
      dosagemProduto1Ha: 0.5,
      capacidadeTanque: 2000,
    });
    expect(res.volumeTotalAgua).toBe(0);
    expect(res.numeroTanques).toBe(0);
  });

  it("deve calcular corretamente para tanques cheios sem fração", () => {
    // 20 ha * 100 L/ha = 2000 L de volume total
    // Capacidade do tanque = 2000 L -> Exatamente 1 tanque cheio
    const res = calcularCalda({
      areaHa: 20,
      volumePorHectare: 100,
      dosagemProduto1Ha: 1.5,
      dosagemProduto2Ha: 0.5,
      capacidadeTanque: 2000,
    });

    expect(res.volumeTotalAgua).toBe(2000);
    expect(res.produto1Total).toBe(30);
    expect(res.produto2Total).toBe(10);
    expect(res.numeroTanques).toBe(1);
    expect(res.temTanqueFracionado).toBe(false);
    expect(res.volumeUltimoTanque).toBe(2000);
    expect(res.produto1PorTanqueCheio).toBe(30);
    expect(res.produto2PorTanqueCheio).toBe(10);
  });

  it("deve calcular corretamente para aplicação com tanque fracionado (saideira)", () => {
    // 30 ha * 100 L/ha = 3000 L total
    // Tanque = 2000 L -> 1 tanque de 2000 L + 1 tanque fracionado de 1000 L
    const res = calcularCalda({
      areaHa: 30,
      volumePorHectare: 100,
      dosagemProduto1Ha: 2.0,
      capacidadeTanque: 2000,
    });

    expect(res.volumeTotalAgua).toBe(3000);
    expect(res.produto1Total).toBe(60);
    expect(res.numeroTanques).toBe(2);
    expect(res.temTanqueFracionado).toBe(true);
    expect(res.volumeUltimoTanque).toBe(1000);
    expect(res.produto1PorTanqueCheio).toBe(40);
    expect(res.produto1UltimoTanque).toBe(20);
  });

  it("não deve criar tanque fracionado fantasma por imprecisão de ponto flutuante", () => {
    const resUp = calcularCalda({
      areaHa: 1.1,
      volumePorHectare: 100,
      dosagemProduto1Ha: 1,
      capacidadeTanque: 110,
    });
    expect(resUp.numeroTanques).toBe(1);
    expect(resUp.temTanqueFracionado).toBe(false);
    expect(resUp.volumeUltimoTanque).toBe(110);

    const resDown = calcularCalda({
      areaHa: 2.3,
      volumePorHectare: 100,
      dosagemProduto1Ha: 1,
      capacidadeTanque: 230,
    });
    expect(resDown.numeroTanques).toBe(1);
    expect(resDown.temTanqueFracionado).toBe(false);
    expect(resDown.volumeUltimoTanque).toBe(230);
  });

  it("deve calcular corretamente quando o volume total é menor que um tanque cheio", () => {
    const res = calcularCalda({
      areaHa: 5,
      volumePorHectare: 100,
      dosagemProduto1Ha: 2,
      capacidadeTanque: 2000,
    });
    expect(res.volumeTotalAgua).toBe(500);
    expect(res.numeroTanques).toBe(1);
    expect(res.temTanqueFracionado).toBe(true);
    expect(res.volumeUltimoTanque).toBe(500);
    expect(res.produto1UltimoTanque).toBe(10);
  });

  it("deve rejeitar dosagens negativas ou valores não finitos", () => {
    expect(
      calcularCalda({
        areaHa: 10,
        volumePorHectare: 100,
        dosagemProduto1Ha: -1,
        capacidadeTanque: 1000,
      }).numeroTanques,
    ).toBe(0);

    expect(
      calcularCalda({
        areaHa: Number.NaN,
        volumePorHectare: 100,
        dosagemProduto1Ha: 1,
        capacidadeTanque: 1000,
      }).numeroTanques,
    ).toBe(0);
  });
});

describe("calcularCaldaMistura", () => {
  it("calcula mistura de tanque com 3 produtos (tanque cheio + saideira)", () => {
    const res = calcularCaldaMistura({
      areaHa: 30,
      volumePorHectare: 100,
      capacidadeTanque: 2000,
      produtos: [
        { nome: "Opera", dosagemHa: 0.5, unidade: "L" },
        { nome: "Engeo Pleno", dosagemHa: 0.25, unidade: "L" },
        { nome: "Assist", dosagemHa: 0.5, unidade: "L" },
      ],
    });

    expect(res.volumeTotalAgua).toBe(3000);
    expect(res.numeroTanques).toBe(2);
    expect(res.temTanqueFracionado).toBe(true);
    expect(res.volumeUltimoTanque).toBe(1000);
    expect(res.produtos).toHaveLength(3);
    expect(res.produtos[0]).toMatchObject({
      nome: "Opera",
      total: 15,
      porTanqueCheio: 10,
      ultimoTanque: 5,
    });
    expect(res.produtos[1]).toMatchObject({
      nome: "Engeo Pleno",
      total: 7.5,
      porTanqueCheio: 5,
      ultimoTanque: 2.5,
    });
  });

  it("rejeita mistura com qualquer dosagem negativa", () => {
    const res = calcularCaldaMistura({
      areaHa: 10,
      volumePorHectare: 100,
      capacidadeTanque: 1000,
      produtos: [
        { nome: "Fungicida", dosagemHa: 1 },
        { nome: "Adjuvante", dosagemHa: -0.2 },
      ],
    });
    expect(res.numeroTanques).toBe(0);
    expect(res.produtos).toEqual([]);
  });

  it("calcula corretamente cobertura parcial (ex: 50% da área mantendo dose cheia por tanque)", () => {
    const res = calcularCaldaMistura({
      areaHa: 79.4,
      volumePorHectare: 100,
      capacidadeTanque: 2000,
      produtos: [
        { nome: "ADSIS", dosagemHa: 0.15, unidade: "L", coberturaPct: 50 },
        { nome: "FEROCE", dosagemHa: 0.6, unidade: "kg", coberturaPct: 100 },
        { nome: "BRAVENGIS", dosagemHa: 2.0, unidade: "L", coberturaPct: 100 },
        { nome: "ZAPP QI 620", dosagemHa: 1.0, unidade: "L", coberturaPct: 100 },
      ],
    });

    expect(res.volumeTotalAgua).toBeCloseTo(7940, 5);
    expect(res.numeroTanques).toBe(4);
    expect(res.temTanqueFracionado).toBe(true);
    expect(res.volumeUltimoTanque).toBeCloseTo(1940, 5);

    expect(res.produtos[0].areaEfetivaHa).toBeCloseTo(39.7, 5);
    expect(res.produtos[0].total).toBeCloseTo(5.955, 3);
    expect(res.produtos[0].porTanqueCheio).toBeCloseTo(3.0, 5);
    expect(res.produtos[1].total).toBeCloseTo(47.64, 5);
    expect(res.produtos[2].total).toBeCloseTo(158.8, 5);
    expect(res.produtos[3].total).toBeCloseTo(79.4, 5);
  });
});
