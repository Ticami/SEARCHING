import React from "react";

/** Aviso curto de carregamento (lido por leitores de tela). */
export function Carregando({ texto = "Carregando…" }) {
  return <p className="note" role="status">{texto}</p>;
}

/** Falha ao carregar dados: mensagem visível e anunciada, com botão para tentar de novo. */
export function ErroDeCarga({ mensagem, onTentar }) {
  return (
    <div className="nota-bloco stack" role="alert">
      <p>{mensagem}</p>
      {onTentar && (
        <div className="toolbar">
          <button type="button" className="btn" onClick={onTentar}>Tentar de novo</button>
        </div>
      )}
    </div>
  );
}
