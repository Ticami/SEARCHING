import React from "react";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { BotaoTema, CHAVE_TEMA, temaInicial } from "../tema.jsx";

const sistema = (claro) =>
  vi.spyOn(window, "matchMedia").mockImplementation((q) => ({ matches: claro && q.includes("light"), media: q, addEventListener() {}, removeEventListener() {} }));
const html = () => document.documentElement;

beforeEach(() => html().removeAttribute("data-tema"));
afterEach(() => vi.restoreAllMocks());

describe("Tema escuro/claro", () => {
  it("primeira visita: segue a preferência do sistema; sem preferência, escuro (padrão da marca)", () => {
    sistema(true);
    expect(temaInicial()).toBe("claro");
    sistema(false);
    expect(temaInicial()).toBe("escuro");
  });

  it("a escolha salva vale mais que a preferência do sistema", () => {
    sistema(true);
    window.localStorage.setItem(CHAVE_TEMA, "escuro");
    expect(temaInicial()).toBe("escuro");
    window.localStorage.setItem(CHAVE_TEMA, "lixo");
    expect(temaInicial()).toBe("claro"); // valor inválido é ignorado
  });

  it("o botão alterna data-tema em <html>, usa aria-pressed e guarda a escolha", async () => {
    sistema(false);
    const u = userEvent.setup();
    render(<BotaoTema />);
    const botao = screen.getByRole("button", { name: "Tema escuro" });
    expect(botao).toHaveAttribute("aria-pressed", "true");
    expect(html()).toHaveAttribute("data-tema", "escuro");
    await u.click(botao);
    expect(botao).toHaveAttribute("aria-pressed", "false");
    expect(html()).toHaveAttribute("data-tema", "claro");
    expect(window.localStorage.getItem(CHAVE_TEMA)).toBe("claro");
    await u.click(botao);
    expect(html()).toHaveAttribute("data-tema", "escuro");
    expect(window.localStorage.getItem(CHAVE_TEMA)).toBe("escuro");
  });

  it("funciona por teclado (Tab + Enter)", async () => {
    sistema(false);
    const u = userEvent.setup();
    render(<BotaoTema />);
    await u.tab();
    expect(screen.getByRole("button", { name: "Tema escuro" })).toHaveFocus();
    await u.keyboard("{Enter}");
    expect(html()).toHaveAttribute("data-tema", "claro");
  });

  it("restaura o tema salvo ao montar de novo", () => {
    window.localStorage.setItem(CHAVE_TEMA, "claro");
    html().setAttribute("data-tema", "claro"); // o /tema-init.js já fez isto antes do React
    render(<BotaoTema />);
    expect(screen.getByRole("button", { name: "Tema escuro" })).toHaveAttribute("aria-pressed", "false");
  });

  it("sem localStorage (bloqueado) o tema ainda alterna", async () => {
    sistema(false);
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => { throw new Error("bloqueado"); });
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => { throw new Error("bloqueado"); });
    expect(temaInicial()).toBe("escuro");
    const u = userEvent.setup();
    render(<BotaoTema />);
    await u.click(screen.getByRole("button", { name: "Tema escuro" }));
    expect(html()).toHaveAttribute("data-tema", "claro");
  });
});

describe("/tema-init.js (aplicado antes do primeiro desenho, sem flash)", () => {
  const codigo = readFileSync(join(process.cwd(), "public", "tema-init.js"), "utf-8");
  const rodar = () => new Function(codigo)();

  it("aplica o tema salvo", () => {
    window.localStorage.setItem(CHAVE_TEMA, "claro");
    rodar();
    expect(html()).toHaveAttribute("data-tema", "claro");
  });

  it("sem escolha salva, usa prefers-color-scheme e, na falta dele, o escuro", () => {
    sistema(true);
    rodar();
    expect(html()).toHaveAttribute("data-tema", "claro");
    sistema(false);
    rodar();
    expect(html()).toHaveAttribute("data-tema", "escuro");
  });

  it("não quebra com localStorage bloqueado", () => {
    sistema(true);
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => { throw new Error("bloqueado"); });
    expect(rodar).not.toThrow();
    expect(html()).toHaveAttribute("data-tema", "claro");
  });

  it("o index.html carrega o script antes do app e as fontes com display=swap", () => {
    const pagina = readFileSync(join(process.cwd(), "index.html"), "utf-8");
    expect(pagina.indexOf('src="/tema-init.js"')).toBeGreaterThan(0);
    expect(pagina.indexOf('src="/tema-init.js"')).toBeLessThan(pagina.indexOf("/src/main.jsx"));
    expect(pagina).toContain("display=swap");
    for (const fonte of ["Fraunces", "IBM+Plex+Sans", "IBM+Plex+Mono"]) expect(pagina).toContain(fonte);
    expect(pagina).not.toMatch(/<script>[^<]/); // nada de script inline (CSP do modo hospedado)
  });
});
