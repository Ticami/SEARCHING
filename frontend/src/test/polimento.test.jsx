import React from "react";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes, Link } from "react-router-dom";
import { describe, expect, it } from "vitest";
import { plural } from "../ui/plural.js";
import { useTituloDaPagina } from "../ui/useTituloDaPagina.js";
import { BotaoTema } from "../tema.jsx";

describe("plural", () => {
  it("usa singular para 1 e plural para o resto", () => {
    expect(plural(1, "link", "links")).toBe("1 link");
    expect(plural(0, "link", "links")).toBe("0 links");
    expect(plural(3, "link", "links")).toBe("3 links");
  });
});

function Casca() {
  const ref = React.useRef(null);
  useTituloDaPagina(ref);
  return (
    <main ref={ref} tabIndex={-1} aria-label="conteudo">
      <Link to="/app/links">ir</Link>
    </main>
  );
}

describe("título e foco por rota", () => {
  it("troca o título da aba e leva o foco ao conteúdo ao mudar de rota", async () => {
    const u = userEvent.setup();
    render(
      <MemoryRouter initialEntries={["/app/reports"]}>
        <Routes><Route path="*" element={<Casca />} /></Routes>
      </MemoryRouter>
    );
    expect(document.title).toBe("Relatórios · SEARCHING");
    await u.click(screen.getByRole("link", { name: "ir" }));
    expect(document.title).toBe("Links · SEARCHING");
    expect(screen.getByLabelText("conteudo")).toHaveFocus();
  });
});

describe("botão de tema", () => {
  it("o nome acessível bate com o texto visível", () => {
    render(<BotaoTema />);
    const b = screen.getByRole("button", { name: "Tema escuro" });
    expect(b).toHaveTextContent("Tema escuro");
    expect(b).not.toHaveAttribute("aria-label");
  });
});
