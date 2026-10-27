import React, { useCallback, useEffect, useState } from "react";
import Icone from "./ui/Icone.jsx";

export const CHAVE_TEMA = "searching_tema";
export const TEMAS = ["escuro", "claro"];

/** Escolha salva > preferência do sistema > escuro (padrão da marca). Mesma regra do /tema-init.js. */
export function temaInicial() {
  try {
    const salvo = window.localStorage.getItem(CHAVE_TEMA);
    if (TEMAS.includes(salvo)) return salvo;
  } catch {
    /* localStorage bloqueado: segue para a preferência do sistema */
  }
  try {
    if (typeof window.matchMedia === "function" && window.matchMedia("(prefers-color-scheme: light)").matches) return "claro";
  } catch {
    /* sem matchMedia */
  }
  return "escuro";
}

export function aplicarTema(tema) {
  document.documentElement.setAttribute("data-tema", tema);
}

export function useTema() {
  const [tema, setTema] = useState(() => {
    const atual = document.documentElement.getAttribute("data-tema");
    return TEMAS.includes(atual) ? atual : temaInicial();
  });

  useEffect(() => {
    aplicarTema(tema);
  }, [tema]);

  const alternar = useCallback(() => {
    setTema((atual) => {
      const novo = atual === "escuro" ? "claro" : "escuro";
      try {
        window.localStorage.setItem(CHAVE_TEMA, novo);
      } catch {
        /* sem localStorage a escolha vale só até recarregar */
      }
      return novo;
    });
  }, []);

  return [tema, alternar];
}

/** Alterna entre o tema escuro e o claro. aria-pressed = tema escuro ligado. */
export function BotaoTema({ comTexto = true, className = "btn-tema" }) {
  const [tema, alternar] = useTema();
  const escuro = tema === "escuro";
  return (
    <button
      type="button"
      className={className}
      onClick={alternar}
      aria-pressed={escuro}
      aria-label="Tema escuro"
      title={escuro ? "Trocar para o tema claro" : "Trocar para o tema escuro"}
    >
      <span className="nav-icone"><Icone nome={escuro ? "lua" : "sol"} /></span>
      {comTexto && <span className="nav-texto">{escuro ? "Tema escuro" : "Tema claro"}</span>}
    </button>
  );
}
