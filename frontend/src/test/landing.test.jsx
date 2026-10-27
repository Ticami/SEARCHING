import React from "react";
import { render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";
import { api } from "./mock-api.js";
import App from "../App.jsx";
import { AuthProvider } from "../auth.jsx";
import Landing from "../pages/Landing.jsx";
import * as conteudo from "../landing/conteudo.js";
import numeros from "../landing/numeros.json";

const landing = () => render(<MemoryRouter><Landing /></MemoryRouter>);
const app = (caminho) => {
  window.history.pushState({}, "", caminho);
  return render(<AuthProvider><App /></AuthProvider>);
};
const LOCAL = { modo: "local", usuario: { id: null, email: "local", nome: "Uso local", papel: "admin" }, csrf: null, atribuidos: null };

afterEach(() => window.history.pushState({}, "", "/"));

describe("Landing page", () => {
  it("tem um único h1, a frase de impacto, o subtítulo e os dois botões", () => {
    landing();
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(screen.getByRole("heading", { level: 1, name: "Preço sem prova é palpite." })).toBeInTheDocument();
    expect(screen.getByText(/guarda um print da página no momento da leitura/)).toBeInTheDocument();
    const principal = screen.getByRole("main");
    expect(within(principal).getByRole("link", { name: /Abrir o aplicativo/ })).toHaveAttribute("href", "/app");
    expect(within(principal).getByRole("link", { name: "Ver demonstração" })).toHaveAttribute("href", "#demonstracao");
  });

  it("não mostra o menu do aplicativo", () => {
    landing();
    expect(screen.queryByRole("navigation", { name: "Menu principal" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /menu lateral/ })).not.toBeInTheDocument();
  });

  it("mostra as capturas com texto alternativo e o aviso de dados fictícios", () => {
    landing();
    const imagens = screen.getAllByRole("img");
    expect(imagens.length).toBeGreaterThanOrEqual(5);
    imagens.forEach((i) => expect(i.getAttribute("alt").length).toBeGreaterThan(15));
    expect(screen.getAllByText(/fictícios/).length).toBeGreaterThan(0);
    expect(screen.getByRole("region", { name: "Demonstração" })).toHaveAttribute("id", "demonstracao");
  });

  it("explica o funcionamento em 3 passos: coletar, validar com print, alertar", () => {
    landing();
    const passos = within(screen.getByRole("region", { name: "Como funciona" })).getAllByRole("listitem");
    expect(passos).toHaveLength(3);
    expect(passos.map((p) => within(p).getByRole("heading", { level: 3 }).textContent)).toEqual(["Coletar", "Validar com print", "Alertar"]);
  });

  it("os números de 'o que tem por baixo' vêm do repositório (numeros.json), não são digitados à mão", () => {
    landing();
    const secao = screen.getByRole("region", { name: "O que tem por baixo" });
    const fmt = (n) => Number(n).toLocaleString("pt-BR");
    expect(within(secao).getByText(fmt(numeros.testes_backend))).toBeInTheDocument();
    expect(within(secao).getByText(fmt(numeros.testes_interface))).toBeInTheDocument();
    expect(within(secao).getByText(fmt(numeros.rotas_da_api))).toBeInTheDocument();
    expect(secao.textContent).toContain(`Versão ${numeros.extensao_versao}`);
    for (const termo of ["Argon2id", "2FA", "auditoria", "Manifest V3", "PostgreSQL", "Docker", "um clique humano"]) {
      expect(secao.textContent.toLowerCase()).toContain(termo.toLowerCase());
    }
    expect(numeros.testes_backend).toBeGreaterThan(300);
  });

  it("traz de 3 a 5 decisões técnicas", () => {
    landing();
    const itens = within(screen.getByRole("region", { name: "Decisões técnicas" })).getAllByRole("listitem");
    expect(itens.length).toBeGreaterThanOrEqual(3);
    expect(itens.length).toBeLessThanOrEqual(5);
  });

  it("rodapé: nome, GitHub do projeto e link para o app; LinkedIn e portfólio só aparecem se preenchidos", () => {
    landing();
    const rodape = screen.getByRole("contentinfo");
    expect(within(rodape).getByText("Mateus Ticami")).toBeInTheDocument();
    expect(within(rodape).getByRole("link", { name: /GitHub do projeto/ })).toHaveAttribute("href", "https://github.com/Ticami/SEARCHING");
    expect(conteudo.LINKEDIN).toBe(""); // não inventamos endereço: a pessoa preenche em landing/conteudo.js
    expect(within(rodape).queryByRole("link", { name: /LinkedIn/ })).not.toBeInTheDocument();
    expect(within(rodape).queryByRole("link", { name: /Portfólio/ })).not.toBeInTheDocument();
  });

  it("links externos abrem com rel seguro e há 'pular para o conteúdo'", () => {
    landing();
    expect(screen.getByRole("link", { name: "Pular para o conteúdo" })).toHaveAttribute("href", "#conteudo");
    expect(screen.getByRole("link", { name: /GitHub do projeto/ })).toHaveAttribute("rel", "noreferrer noopener");
  });

  it("tem o botão de tema", () => {
    landing();
    expect(screen.getByRole("button", { name: "Tema escuro" })).toHaveAttribute("aria-pressed");
  });
});

describe("Rotas: landing em / e aplicativo em /app", () => {
  it("/ mostra a landing mesmo com o aplicativo pronto (modo local), sem o menu", async () => {
    api({ "GET /api/auth/eu": LOCAL });
    app("/");
    expect(await screen.findByRole("heading", { level: 1, name: "Preço sem prova é palpite." })).toBeInTheDocument();
    expect(screen.queryByRole("navigation", { name: "Menu principal" })).not.toBeInTheDocument();
  });

  it("modo local: /app abre o aplicativo direto, sem login", async () => {
    api({ "GET /api/auth/eu": LOCAL, "GET /api/revisoes": [] });
    app("/app");
    expect(await screen.findByRole("navigation", { name: "Menu principal" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Entrar" })).not.toBeInTheDocument();
  });

  it("modo hospedado: a landing é pública e /app pede login", async () => {
    api({ "GET /api/auth/eu": [401, { error: "Entre" }] });
    const { unmount } = app("/");
    expect(await screen.findByRole("heading", { level: 1, name: "Preço sem prova é palpite." })).toBeInTheDocument();
    unmount();
    app("/app");
    expect(await screen.findByRole("button", { name: "Entrar" })).toBeInTheDocument();
  });

  it("os caminhos antigos redirecionam para /app/...", async () => {
    api({ "GET /api/auth/eu": LOCAL, "GET /api/revisoes": [], "GET /api/links": [], "GET /api/historico": [] });
    app("/links");
    expect(await screen.findByRole("navigation", { name: "Menu principal" })).toBeInTheDocument();
    expect(window.location.pathname).toBe("/app/links");
  });

  it("o link de redefinição de senha (/redefinir) continua abrindo a tela de nova senha", async () => {
    api({ "GET /api/auth/eu": [401, { error: "Entre" }] });
    app("/redefinir?token=abc");
    expect(await screen.findByRole("form", { name: "Nova senha" })).toBeInTheDocument();
  });
});
