import React from "react";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { afterEach, describe, expect, it } from "vitest";
import { api, chamadas } from "./mock-api.js";
import { AuthProvider, Login, useAuth } from "../auth.jsx";
import Alerts from "../pages/Alerts.jsx";
import Home from "../pages/Home.jsx";
import Links from "../pages/Links.jsx";
import Prints from "../pages/Prints.jsx";
import Reports from "../pages/Reports.jsx";

const ADMIN = { modo: "local", usuario: { id: null, email: "local", nome: "Uso local", papel: "admin" }, csrf: null, atribuidos: null };

function Pronto({ children }) {
  const { carregando } = useAuth();
  return carregando ? null : children;
}
const tela = (filho) => render(<MemoryRouter><AuthProvider><Pronto>{filho}</Pronto></AuthProvider></MemoryRouter>);
const contar = (metodo, url) => chamadas.filter((c) => c.metodo === metodo && c.url.startsWith(url)).length;

afterEach(() => window.history.pushState({}, "", "/"));

describe("Estados de erro, vazio e carregamento", () => {
  it("Links: se a API recusa o novo link, mostra o motivo e mantém o que foi digitado (não diz 'adicionado')", async () => {
    api({ "GET /api/auth/eu": ADMIN, "GET /api/links": [], "POST /api/links": [409, { error: "Já existe um produto com este nome." }] });
    const u = userEvent.setup();
    tela(<Links />);
    await u.type(await screen.findByPlaceholderText("Nome do produto"), "Galaxy S25");
    await u.type(screen.getByPlaceholderText("URL do produto"), "https://www.magazineluiza.com.br/x/p/1/");
    await u.click(screen.getByRole("button", { name: "Adicionar" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Já existe um produto com este nome.");
    expect(screen.queryByText("Link adicionado!")).not.toBeInTheDocument();
    expect(screen.getByPlaceholderText("Nome do produto")).toHaveValue("Galaxy S25");
  });

  it("Links: sucesso limpa os campos e avisa como status (não como alerta)", async () => {
    api({ "GET /api/auth/eu": ADMIN, "GET /api/links": [], "POST /api/links": { id: 1 } });
    const u = userEvent.setup();
    tela(<Links />);
    await u.type(await screen.findByPlaceholderText("Nome do produto"), "Galaxy S25");
    await u.type(screen.getByPlaceholderText("URL do produto"), "https://www.magazineluiza.com.br/x/p/1/");
    await u.click(screen.getByRole("button", { name: "Adicionar" }));
    expect(await screen.findByRole("status", { name: "" })).toBeTruthy();
    await waitFor(() => expect(screen.getByPlaceholderText("Nome do produto")).toHaveValue(""));
    expect(screen.getByText("Link adicionado!")).toHaveAttribute("role", "status");
  });

  it("Links: falha ao carregar aparece como erro (não como lista vazia) e dá para tentar de novo", async () => {
    api({ "GET /api/auth/eu": ADMIN, "GET /api/links": [500, { error: "Banco indisponível." }] });
    const u = userEvent.setup();
    tela(<Links />);
    expect(await screen.findByRole("alert")).toHaveTextContent("Banco indisponível.");
    expect(screen.queryByText("Sem links cadastrados")).not.toBeInTheDocument();
    const antes = contar("GET", "/api/links");
    await u.click(screen.getByRole("button", { name: "Tentar de novo" }));
    await waitFor(() => expect(contar("GET", "/api/links")).toBe(antes + 1));
  });

  it("Relatórios: mostra 'Carregando…' antes de decidir que não há registros", async () => {
    api({ "GET /api/auth/eu": ADMIN, "GET /api/historico": [] });
    tela(<Reports />);
    expect(await screen.findByText("Carregando…")).toBeInTheDocument();
    expect(await screen.findByText("Nenhum registro encontrado com os filtros atuais.")).toBeInTheDocument();
  });

  it("Relatórios: falha ao carregar mostra o erro e não a mensagem de vazio", async () => {
    api({ "GET /api/auth/eu": ADMIN, "GET /api/historico": [500, { error: "Falha no servidor." }] });
    tela(<Reports />);
    expect(await screen.findByRole("alert")).toHaveTextContent("Falha no servidor.");
    expect(screen.queryByText("Nenhum registro encontrado com os filtros atuais.")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Tentar de novo" })).toBeInTheDocument();
  });

  it("Prints: erro ao listar as datas aparece como erro, não como 'nenhuma coleta'", async () => {
    api({ "GET /api/auth/eu": ADMIN, "GET /api/prints-galeria": [500, { error: "Sem acesso à pasta de prints." }], "GET /api/links": [] });
    tela(<Prints />);
    expect(await screen.findByRole("alert")).toHaveTextContent("Sem acesso à pasta de prints.");
    expect(screen.queryByText("Nenhuma coleta com print encontrada.")).not.toBeInTheDocument();
  });

  it("Prints: sem erro e sem datas mostra o estado vazio", async () => {
    api({ "GET /api/auth/eu": ADMIN, "GET /api/prints-galeria": { datas: [] }, "GET /api/links": [] });
    tela(<Prints />);
    expect(await screen.findByText("Nenhuma coleta com print encontrada.")).toBeInTheDocument();
  });

  it("Início: se o resumo não carrega, mostra o erro com 'Tentar de novo'", async () => {
    api({ "GET /api/auth/eu": ADMIN, "GET /api/saude": [500, { error: "Resumo indisponível." }], "GET /api/links": [], "GET /api/historico": [] });
    tela(<Home />);
    expect(await screen.findByText("Resumo indisponível.")).toBeInTheDocument();
    expect(screen.getAllByRole("button", { name: "Tentar de novo" }).length).toBeGreaterThan(0);
  });

  it("Início: se o histórico não carrega, o gráfico mostra o erro (e não 'ainda não há coletas')", async () => {
    api({ "GET /api/auth/eu": ADMIN, "GET /api/saude": { periodo_dias: 7, lojas: [], alertas: {} }, "GET /api/links": [], "GET /api/historico": [500, {}] });
    tela(<Home />);
    expect(await screen.findByText("Não consegui carregar o histórico das coletas.")).toBeInTheDocument();
    expect(screen.queryByText("Ainda não há coletas para mostrar.")).not.toBeInTheDocument();
  });

  it("Alertas: enquanto carrega não afirma 'Não configurado'; falha mostra erro", async () => {
    let liberar;
    const lenta = new Promise((r) => { liberar = () => r([500, {}]); });
    api({ "GET /api/auth/eu": ADMIN, "GET /api/alertas": () => lenta, "GET /api/alertas/regras": [] });
    tela(<Alerts />);
    expect((await screen.findAllByText("Carregando…")).length).toBeGreaterThan(0);
    expect(screen.queryByText("Não configurado")).not.toBeInTheDocument();
    liberar();
    expect(await screen.findByRole("alert")).toHaveTextContent("Não consegui carregar os alertas.");
  });
});

describe("Login: link de redefinição e tipos de aviso", () => {
  const entrar = () => {
    api({ "GET /api/auth/eu": [401, {}] });
    return render(<AuthProvider><Login /></AuthProvider>);
  };

  it("/redefinir sem token mostra 'link inválido' e leva a pedir outro, em vez de um formulário que não funciona", async () => {
    window.history.pushState({}, "", "/redefinir");
    const u = userEvent.setup();
    entrar();
    expect(await screen.findByText("Este link de redefinição é inválido ou expirou.")).toBeInTheDocument();
    expect(screen.queryByRole("form", { name: "Nova senha" })).not.toBeInTheDocument();
    await u.click(screen.getByRole("button", { name: "Pedir um novo link" }));
    expect(await screen.findByRole("form", { name: "Recuperar senha" })).toBeInTheDocument();
  });

  it("/redefinir com token mostra o formulário de nova senha", async () => {
    window.history.pushState({}, "", "/redefinir?token=abc");
    entrar();
    expect(await screen.findByRole("form", { name: "Nova senha" })).toBeInTheDocument();
  });

  it("o aviso de 'link enviado' é status (sucesso); o de senha errada é alerta (erro)", async () => {
    api({
      "GET /api/auth/eu": [401, {}],
      "POST /api/auth/recuperar": { message: "Se este e-mail tem conta, enviamos um link." },
      "POST /api/auth/login": [401, { error: "E-mail ou senha incorretos." }],
    });
    const u = userEvent.setup();
    render(<AuthProvider><Login /></AuthProvider>);
    await u.click(await screen.findByRole("button", { name: "Esqueci a senha" }));
    await u.type(screen.getByLabelText("E-mail da conta"), "a@x.com");
    await u.click(screen.getByRole("button", { name: "Enviar link" }));
    const ok = await screen.findByText(/enviamos um link/);
    expect(ok).toHaveAttribute("role", "status");
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    await u.click(screen.getByRole("button", { name: "Voltar" }));
    await u.clear(screen.getByLabelText("E-mail"));
    await u.type(screen.getByLabelText("E-mail"), "a@x.com");
    await u.type(screen.getByLabelText("Senha"), "errada-errada-12");
    await u.click(screen.getByRole("button", { name: "Entrar" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("E-mail ou senha incorretos.");
    expect(within(screen.getByRole("alert")).queryByText(/enviamos/)).not.toBeInTheDocument();
  });
});
