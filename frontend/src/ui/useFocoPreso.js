import { useEffect } from "react";

const FOCAVEIS = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/**
 * Prende o Tab dentro do elemento `ref` enquanto `chave` for verdadeira, fecha com Esc (`aoFechar`) e, ao desligar,
 * devolve o foco a quem o tinha antes (ex.: o botão que abriu o diálogo). Trocar `chave` por outro valor verdadeiro
 * (ex.: abrir outro filtro) religa a armadilha no novo elemento.
 */
export function useFocoPreso(chave, ref, aoFechar) {
  useEffect(() => {
    if (!chave || !ref.current) return undefined;
    const anterior = document.activeElement;
    const focaveis = () => (ref.current ? [...ref.current.querySelectorAll(FOCAVEIS)] : []);
    if (!ref.current.contains(document.activeElement)) (focaveis()[0] || ref.current).focus();

    const aoTeclar = (e) => {
      if (e.key === "Escape") {
        if (aoFechar) aoFechar();
        return;
      }
      if (e.key !== "Tab" || !ref.current) return;
      const lista = focaveis();
      if (lista.length === 0) {
        e.preventDefault();
        return;
      }
      const primeiro = lista[0];
      const ultimo = lista[lista.length - 1];
      const dentro = ref.current.contains(document.activeElement);
      if (!dentro || (e.shiftKey && document.activeElement === primeiro)) {
        e.preventDefault();
        (e.shiftKey ? ultimo : primeiro).focus();
      } else if (!e.shiftKey && document.activeElement === ultimo) {
        e.preventDefault();
        primeiro.focus();
      }
    };
    document.addEventListener("keydown", aoTeclar);
    return () => {
      document.removeEventListener("keydown", aoTeclar);
      if (anterior && typeof anterior.focus === "function" && document.contains(anterior)) anterior.focus();
    };
    // aoFechar fica de fora de propósito: só a troca de `chave` religa a armadilha
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chave]);
}
