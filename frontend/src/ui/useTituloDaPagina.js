import { useEffect, useRef } from "react";
import { useLocation } from "react-router-dom";

const TITULOS = {
  "/app": "Início",
  "/app/reports": "Relatórios",
  "/app/curves": "Curvas",
  "/app/prints": "Prints",
  "/app/links": "Links",
  "/app/links/historico": "Histórico de links",
  "/app/review": "Revisão de links",
  "/app/alerts": "Alertas",
  "/app/assisted": "Coleta assistida",
  "/app/conta": "Minha conta",
  "/app/usuarios": "Usuários",
};

/** Título da aba por rota e, ao trocar de rota, foco no conteúdo (leitores de tela anunciam a nova página). */
export function useTituloDaPagina(refConteudo) {
  const { pathname } = useLocation();
  const primeira = useRef(true);
  useEffect(() => {
    const nome = TITULOS[pathname.replace(/\/$/, "")];
    document.title = nome ? `${nome} · SEARCHING` : "SEARCHING";
    if (primeira.current) {
      primeira.current = false;
      return;
    }
    refConteudo.current?.focus({ preventScroll: true });
  }, [pathname, refConteudo]);
}
