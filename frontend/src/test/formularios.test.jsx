import React from "react";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";
import { api, chamadas } from "./mock-api.js";
import { AuthProvider, Conta, Login, Usuarios, useAuth } from "../auth.jsx";
import Alerts from "../pages/Alerts.jsx";
import Landing from "../pages/Landing.jsx";
import Links from "../pages/Links.jsx";
import Prints from "../pages/Prints.jsx";
import Reports from "../pages/Reports.jsx";
import Review from "../pages/Review.jsx";

const LOCAL = { modo: "local", usuario: { id: null, email: "local", nome: "Uso local", papel: "admin" }, csrf: null, atribuidos: null };
const HOSP = (papel = "admin") => ({ modo: "hospedado", usuario: { id: 1, email: "a@x.com", nome: "Admin", papel, ativo: true, totp_ativo: true }, csrf: "t", atribuidos: [] });

function Pronto({ children }) {
  const { carregando } = useAuth();
  return carregando ? null : children;
}
const tela = (filho) => render(<MemoryRouter><AuthProvider><Pronto>{filho}</Pronto></AuthProvider></MemoryRouter>);
const ultima = (metodo, url) => [...chamadas].reverse().find((c) => c.metodo === metodo && c.url.startsWith(url));

afterEach(() => vi.restoreAllMocks());

describe("Foco em diálogos", () => {
  it("modal do print: o foco entra, o Tab fica dentro, Esc fecha e o foco volta à miniatura", async () => {
    api({
      "GET /api/auth/eu": LOCAL, "GET /api/links": [],
      "GET /api/prints-galeria": (url) => (url.includes("data=") ? { itens: [{ id: 1, produto: "Galaxy S25", pix: "R$ 1", status: "OK", coletado_em: "2026-10-27T10:00:00", print_url: "/p.png" }] } : { datas: [{ data: "2026-10-27", com_print: 1 }] }),
    });
    const u = userEvent.setup();
    tela(<Prints />);
    await u.click(await screen.findByRole("button", { name: /27\/10\/2026/ }));
    const miniatura = await screen.findByRole("button", { name: /Ampliar o print de Galaxy S25/ });
    await u.click(miniatura);
    const modal = await screen.findByRole("dialog", { name: "Print ampliado" });
    expect(within(modal).getByRole("button", { name: "Fechar" })).toHaveFocus();
    await u.tab(); // só há um elemento focável: o Tab não escapa do modal
    expect(within(modal).getByRole("button", { name: "Fechar" })).toHaveFocus();
    await u.tab({ shift: true });
    expect(modal.contains(document.activeElement)).toBe(true);
    await u.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    expect(screen.getByRole("button", { name: /Ampliar o print de Galaxy S25/ })).toHaveFocus();
  });

  it("filtro de Relatórios: foco dentro do diálogo, Esc fecha e devolve o foco ao botão do filtro", async () => {
    api({ "GET /api/auth/eu": LOCAL, "GET /api/historico": [{ ID: 1, DATA: "2026-10-27 10:00:00", MODELO: "Galaxy S25", LOJA: "Magalu", PIX: "R$ 1", CARTAO_DE_CREDITO: "R$ 2", STATUS: "OK" }] });
    const u = userEvent.setup();
    tela(<Reports />);
    const botao = await screen.findByRole("button", { name: "Filtrar loja" });
    await u.click(botao);
    const dialogo = await screen.findByRole("dialog", { name: "Filtrar loja" });
    expect(dialogo.contains(document.activeElement)).toBe(true);
    await u.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    expect(screen.getByRole("button", { name: "Filtrar loja" })).toHaveFocus();
  });
});

describe("Login: atributos, foco e erros ligados aos campos", () => {
  it("campos com name, sem correção ortográfica e erro ligado por aria-describedby; foco volta à senha", async () => {
    api({ "GET /api/auth/eu": [401, {}], "POST /api/auth/login": [401, { error: "E-mail ou senha incorretos." }] });
    const u = userEvent.setup();
    render(<AuthProvider><Login /></AuthProvider>);
    const email = await screen.findByLabelText("E-mail");
    expect(email).toHaveAttribute("name", "email");
    expect(email).toHaveAttribute("spellcheck", "false");
    expect(email).toHaveAttribute("autocapitalize", "none");
    await u.type(email, "a@x.com");
    await u.type(screen.getByLabelText("Senha"), "errada-errada-12");
    await u.click(screen.getByRole("button", { name: "Entrar" }));
    const alerta = await screen.findByRole("alert");
    expect(alerta).toHaveAttribute("id", "aviso-login");
    expect(screen.getByLabelText("Senha")).toHaveAttribute("aria-describedby", "aviso-login");
    expect(screen.getByLabelText("Senha")).toHaveAttribute("aria-invalid", "true");
    expect(screen.getByLabelText("Senha")).toHaveFocus();
  });

  it("quando pede o código do autenticador, leva o foco ao campo do código (6 dígitos)", async () => {
    api({ "GET /api/auth/eu": [401, {}], "POST /api/auth/login": [401, { error: "Informe o código.", codigo: "2fa_necessario" }] });
    const u = userEvent.setup();
    render(<AuthProvider><Login /></AuthProvider>);
    await u.type(await screen.findByLabelText("E-mail"), "a@x.com");
    await u.type(screen.getByLabelText("Senha"), "Senha-Forte-123");
    await u.click(screen.getByRole("button", { name: "Entrar" }));
    const codigo = await screen.findByLabelText("Código do autenticador");
    await waitFor(() => expect(codigo).toHaveFocus());
    expect(codigo).toHaveAttribute("maxlength", "6");
    expect(codigo).toHaveAttribute("inputmode", "numeric");
    expect(codigo).toHaveAttribute("pattern", "[0-9]{6}");
  });
});

describe("Formulários com Enter e erro ao lado do campo", () => {
  it("Alertas: Enter nos campos salva o padrão (é um <form>) e o erro aparece junto dos campos", async () => {
    const cfg = { alertas_ativos: "1", alerta_pct_queda: "5", alerta_degrau_pct: "2", alerta_base_preco: "pix", alerta_base_comparacao: "ultimo", alerta_dias_janela: "30", resumo_diario_email: "0", resumo_semanal_email: "0" };
    api({
      "GET /api/auth/eu": LOCAL, "GET /api/alertas": { smtp: { configurado: true, remetente: "r@x", destinatarios: ["a@x.com"], servidor: "s" }, destinatarios: { configurados: [] }, config: cfg, alertas: [] },
      "GET /api/alertas/regras": [], "PUT /api/alertas/config": [400, { error: "alerta_pct_queda: o percentual deve estar entre 0 e 100" }],
    });
    const u = userEvent.setup();
    tela(<Alerts />);
    const campo = await screen.findByLabelText("Queda mínima para avisar (%)");
    expect(campo).toHaveAttribute("inputmode", "decimal");
    await u.clear(campo);
    await u.type(campo, "500{Enter}");
    await waitFor(() => expect(ultima("PUT", "/api/alertas/config").corpo.alerta_pct_queda).toBe("500"));
    const erro = await screen.findByText(/o percentual deve estar entre 0 e 100/);
    expect(erro).toHaveAttribute("role", "alert");
    expect(campo).toHaveAttribute("aria-invalid", "true");
    expect(campo).toHaveAttribute("aria-describedby", erro.getAttribute("id"));
  });

  it("Alertas: destinatários usam type=email multiple, Enter salva e o erro aparece ao lado do campo", async () => {
    api({
      "GET /api/auth/eu": LOCAL, "GET /api/alertas": { smtp: { configurado: true, remetente: "r@x", destinatarios: [], servidor: "s" }, destinatarios: { configurados: [] }, config: {}, alertas: [] },
      "GET /api/alertas/regras": [], "PUT /api/alertas/destinatarios": [400, { error: "E-mail inválido: sem-arroba" }],
    });
    const u = userEvent.setup();
    tela(<Alerts />);
    const campo = await screen.findByLabelText(/Destinatários dos alertas/);
    expect(campo).toHaveAttribute("type", "email");
    expect(campo).toHaveAttribute("multiple");
    expect(campo).toHaveAttribute("spellcheck", "false");
    await u.type(campo, "sem-arroba{Enter}");
    const erro = await screen.findByText("E-mail inválido: sem-arroba");
    expect(erro).toHaveAttribute("role", "alert");
    expect(campo).toHaveAttribute("aria-describedby", erro.getAttribute("id"));
  });

  it("Links: Enter no campo de nome envia o formulário; o campo de URL é type=url sem autocomplete", async () => {
    api({ "GET /api/auth/eu": LOCAL, "GET /api/links": [], "POST /api/links": { id: 1 } });
    const u = userEvent.setup();
    tela(<Links />);
    const url = await screen.findByLabelText("URL do produto");
    expect(url).toHaveAttribute("type", "url");
    expect(url).toHaveAttribute("autocomplete", "off");
    expect(url).toHaveAttribute("spellcheck", "false");
    await u.type(url, "https://www.magazineluiza.com.br/x/p/1/");
    await u.type(screen.getByLabelText("Nome do produto"), "Galaxy S25{Enter}");
    await waitFor(() => expect(ultima("POST", "/api/links").corpo).toMatchObject({ nome: "Galaxy S25" }));
  });
});

describe("Usuários: confirmação e valores copiáveis", () => {
  const base = () => ({
    "GET /api/auth/eu": HOSP(),
    "GET /api/usuarios": [{ id: 2, email: "ana@x.com", nome: "Ana", papel: "coletor", ativo: true }],
    "GET /api/links": [], "GET /api/atribuicoes": {}, "GET /api/auditoria": [], "GET /api/sessoes": [], "GET /api/retencao": { dias: 0 },
  });

  it("sem confirmar, nada acontece: papel, desativar e redefinir senha pedem confirmação", async () => {
    api({ ...base(), "PATCH /api/usuarios/2": { id: 2 }, "POST /api/usuarios/2/redefinir-senha": { senha_temporaria: "X" } });
    const confirmar = vi.spyOn(window, "confirm").mockReturnValue(false);
    const u = userEvent.setup();
    tela(<Usuarios />);
    const cartao = (await screen.findByText("Ana")).closest(".secao");
    await u.selectOptions(within(cartao).getByRole("combobox", { name: "Papel de Ana" }), "admin");
    await u.click(within(cartao).getByRole("button", { name: "Desativar Ana" }));
    await u.click(within(cartao).getByRole("button", { name: "Redefinir a senha de Ana" }));
    expect(confirmar).toHaveBeenCalledTimes(3);
    expect(ultima("PATCH", "/api/usuarios/2")).toBeUndefined();
    expect(ultima("POST", "/api/usuarios/2/redefinir-senha")).toBeUndefined();
    expect(within(cartao).getByRole("combobox", { name: "Papel de Ana" })).toHaveValue("coletor"); // o select volta ao valor real
  });

  it("a senha provisória aparece como texto copiável, com botão Copiar", async () => {
    api({ ...base(), "POST /api/usuarios/2/redefinir-senha": { senha_temporaria: "Provisoria-777", aviso: "A pessoa terá de trocá-la." } });
    vi.spyOn(window, "confirm").mockReturnValue(true);
    const u = userEvent.setup();
    const escrever = vi.spyOn(navigator.clipboard, "writeText").mockResolvedValue();
    tela(<Usuarios />);
    await u.click(await screen.findByRole("button", { name: "Redefinir a senha de Ana" }));
    const segredo = await screen.findByText("Provisoria-777");
    expect(segredo.tagName).toBe("CODE");
    expect(segredo).toHaveAttribute("translate", "no");
    await u.click(screen.getByRole("button", { name: "Copiar senha provisória" }));
    expect(escrever).toHaveBeenCalledWith("Provisoria-777");
    expect(await screen.findByText("Copiado para a área de transferência")).toBeInTheDocument();
  });

  it("erro do servidor em Usuários é anunciado como alerta", async () => {
    api({ ...base(), "POST /api/usuarios": [409, { error: "Já existe um usuário com este e-mail." }] });
    const u = userEvent.setup();
    tela(<Usuarios />);
    await u.type(await screen.findByPlaceholderText("E-mail"), "ana@x.com");
    await u.click(screen.getByRole("button", { name: "Criar" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Já existe um usuário com este e-mail.");
  });

  it("token criado em Minha conta tem botão Copiar", async () => {
    api({ "GET /api/auth/eu": HOSP("coletor"), "GET /api/minhas-sessoes": [], "GET /api/meus-tokens": [], "POST /api/meus-tokens": { token: "sch_l_ABC", aviso: "Guarde agora.", info: {} } });
    const u = userEvent.setup();
    tela(<Conta />);
    await u.click(await screen.findByRole("button", { name: "Criar token de leitura" }));
    expect(await screen.findByText("sch_l_ABC")).toHaveAttribute("translate", "no");
    expect(screen.getByRole("button", { name: "Copiar o token" })).toBeInTheDocument();
  });
});

describe("Estrutura e mídia", () => {
  it("Revisão: a hierarquia de títulos não pula níveis (h2 -> h3), sem h4", async () => {
    api({
      "GET /api/auth/eu": LOCAL,
      "GET /api/revisoes": [{ id: 1, motivo: "LINK_QUEBRADO", produto: { id: 7, nome: "Galaxy S25", loja: "Magalu", url_atual: "https://x/p/1/" }, candidatos: [], criado_em: "2026-10-27T10:00:00", ultima_coleta: null }],
    });
    tela(<Review />);
    await screen.findByRole("heading", { level: 2, name: "Galaxy S25" });
    expect(screen.queryAllByRole("heading", { level: 4 })).toHaveLength(0);
    expect(screen.getAllByRole("heading", { level: 3 }).map((h) => h.textContent)).toEqual(["Link atual", "Candidatos sugeridos", "Colar link manualmente"]);
  });

  it("Landing: a demonstração não toca sozinha; tem botão Reproduzir/Pausar", async () => {
    const u = userEvent.setup();
    render(<MemoryRouter><Landing /></MemoryRouter>);
    const regiao = screen.getByRole("region", { name: "Demonstração" });
    const imagem = () => within(regiao).getAllByRole("img")[0];
    expect(imagem().getAttribute("src")).toMatch(/demonstracao-parada\.png$/);
    const botao = within(regiao).getByRole("button", { name: "Reproduzir demonstração" });
    expect(botao).toHaveAttribute("aria-pressed", "false");
    await u.click(botao);
    expect(imagem().getAttribute("src")).toMatch(/demonstracao\.gif$/);
    expect(within(regiao).getByRole("button", { name: "Pausar demonstração" })).toHaveAttribute("aria-pressed", "true");
    await u.click(within(regiao).getByRole("button", { name: "Pausar demonstração" }));
    expect(imagem().getAttribute("src")).toMatch(/demonstracao-parada\.png$/);
  });

  it("Landing: imagens com largura e altura declaradas (sem deslocar o layout ao carregar)", () => {
    render(<MemoryRouter><Landing /></MemoryRouter>);
    screen.getAllByRole("img").forEach((i) => {
      expect(i).toHaveAttribute("width");
      expect(i).toHaveAttribute("height");
    });
  });
});
