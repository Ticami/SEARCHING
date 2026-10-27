import React from "react";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import Icone, { NOMES_DE_ICONES } from "../ui/Icone.jsx";
import Selo, { variantePorStatus } from "../ui/Selo.jsx";
import { CabecalhoPagina, Campo, Metrica, Secao, Tabela } from "../ui/Pagina.jsx";

describe("Componentes base", () => {
  it("ícones são SVG de linha decorativos (ocultos de leitores de tela, traço uniforme) e não há emoji", () => {
    const { container } = render(<>{NOMES_DE_ICONES.map((n) => <Icone key={n} nome={n} />)}</>);
    const svgs = container.querySelectorAll("svg");
    expect(svgs.length).toBe(NOMES_DE_ICONES.length);
    svgs.forEach((s) => {
      expect(s).toHaveAttribute("aria-hidden", "true");
      expect(s).toHaveAttribute("stroke-width", "1.5");
      expect(s).toHaveAttribute("fill", "none");
      expect(s.children.length).toBeGreaterThan(0); // nenhum nome sem desenho
    });
    expect(container.textContent).toBe("");
  });

  it("selo sempre mostra o status por texto; a cor é só reforço", () => {
    render(<><Selo status="BLOQUEIO" /><Selo status="PRODUTO_DIVERGENTE" /><Selo status="OK" /><Selo status="INDISPONIVEL" /></>);
    expect(screen.getByText("BLOQUEIO")).toHaveClass("selo", "erro");
    expect(screen.getByText("PRODUTO DIVERGENTE")).toHaveClass("aviso");
    expect(screen.getByText("OK")).toHaveClass("ok");
    expect(screen.getByText("INDISPONIVEL")).not.toHaveClass("ok", "erro", "aviso");
    expect(variantePorStatus("LINK QUEBRADO")).toBe("erro");
  });

  it("cabeçalho de página tem um h1, apoio e ações", () => {
    render(<CabecalhoPagina titulo="Relatórios" apoio="Coletas por dia"><button>Exportar</button></CabecalhoPagina>);
    expect(screen.getByRole("heading", { level: 1, name: "Relatórios" })).toBeInTheDocument();
    expect(screen.getByText("Coletas por dia")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Exportar" })).toBeInTheDocument();
  });

  it("seção vira região nomeada; métrica e campo expõem rótulo", () => {
    render(
      <Secao titulo="Resumo">
        <Metrica rotulo="Taxa de sucesso" valor="96,2%" detalhe="25 de 26" destaque />
        <Campo rotulo="Dias"><input type="number" /></Campo>
      </Secao>
    );
    expect(screen.getByRole("region", { name: "Resumo" })).toBeInTheDocument();
    expect(screen.getByText("96,2%").closest(".metrica")).toHaveClass("destaque");
    expect(screen.getByLabelText("Dias")).toBeInTheDocument();
  });

  it("tabela tem região rolável nomeada, focável por teclado, e legenda", () => {
    render(<Tabela legenda="Alertas enviados"><thead><tr><th>Data</th></tr></thead><tbody><tr><td>hoje</td></tr></tbody></Tabela>);
    const regiao = screen.getByRole("region", { name: "Alertas enviados" });
    expect(regiao).toHaveAttribute("tabindex", "0");
    expect(screen.getByRole("table", { name: "Alertas enviados" })).toBeInTheDocument();
  });
});
