import React from "react";

// Status de uma coleta -> variante visual. O texto do selo sempre diz o status: a cor nunca é a única informação.
const VARIANTE = {
  OK: "ok",
  SUSPEITO: "aviso",
  BLOQUEIO: "erro",
  LINK_QUEBRADO: "erro",
  PRODUTO_DIVERGENTE: "aviso",
  PRECO_NAO_ENCONTRADO: "aviso",
  INDISPONIVEL: "",
  TIMEOUT: "",
  ERRO: "",
};

const normalizar = (s) => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toUpperCase().replaceAll(" ", "_").split("_/")[0];
export const variantePorStatus = (status) => VARIANTE[normalizar(status)] ?? "";
export const rotuloDoStatus = (status) => String(status || "").replaceAll("_", " ");

/** Selo de texto curto. `status` escolhe a variante; `variante` força (ok | aviso | erro). */
export default function Selo({ status, variante, children, ...resto }) {
  const v = variante ?? variantePorStatus(status);
  return (
    <span className={`selo ${v}`.trim()} {...resto}>
      {children ?? rotuloDoStatus(status)}
    </span>
  );
}
