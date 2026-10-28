import React, { useState } from "react";

/** Valor que a pessoa precisa copiar (token, senha provisória): texto selecionável, botão "Copiar" e aviso a leitores de tela. */
export default function ValorCopiavel({ valor, rotulo }) {
  const [copiado, setCopiado] = useState(false);
  const copiar = async () => {
    try {
      await navigator.clipboard.writeText(valor);
      setCopiado(true);
      setTimeout(() => setCopiado(false), 2000);
    } catch {
      setCopiado(false); // sem permissão da área de transferência: o texto continua selecionável
    }
  };
  return (
    <span className="row" style={{ display: "inline-flex" }}>
      <code translate="no" className="segredo">{valor}</code>
      <button type="button" className="btn" onClick={copiar} aria-label={`Copiar ${rotulo}`}>
        {copiado ? "Copiado" : "Copiar"}
      </button>
      <span className="sr-only" role="status">{copiado ? "Copiado para a área de transferência" : ""}</span>
    </span>
  );
}
