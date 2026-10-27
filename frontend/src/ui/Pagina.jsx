import React from "react";

/** Cabeçalho de página: título em serifa, apoio curto e ações à direita, com filete dourado embaixo. */
export function CabecalhoPagina({ titulo, apoio, children }) {
  return (
    <header className="pagina-cab">
      <div>
        <h1>{titulo}</h1>
        {apoio && <p>{apoio}</p>}
      </div>
      {children && <div className="toolbar">{children}</div>}
    </header>
  );
}

/** Seção com título e ações opcionais; seções vizinhas se separam por uma linha fina. */
export function Secao({ titulo, acoes, id, children, ...resto }) {
  return (
    <section className="secao" id={id} aria-label={typeof titulo === "string" ? titulo : undefined} {...resto}>
      {(titulo || acoes) && (
        <header>
          {titulo && <h2>{titulo}</h2>}
          {acoes && <div className="toolbar">{acoes}</div>}
        </header>
      )}
      {children}
    </section>
  );
}

/** Número em destaque com rótulo e detalhe (ex.: taxa de sucesso). `destaque` usa o tamanho grande em dourado. */
export function Metrica({ rotulo, valor, detalhe, destaque = false }) {
  return (
    <div className={`metrica${destaque ? " destaque" : ""}`}>
      <span className="rotulo">{rotulo}</span>
      <span className="valor num-serif">{valor}</span>
      {detalhe && <span className="detalhe">{detalhe}</span>}
    </div>
  );
}

/** Campo de formulário: rótulo visível + controle (o <label> envolve o controle, então o nome acessível é o rótulo). */
export function Campo({ rotulo, dica, children, className = "" }) {
  return (
    <label className={`stack ${className}`.trim()}>
      <span>{rotulo}</span>
      {children}
      {dica && <span className="note">{dica}</span>}
    </label>
  );
}

/** Tabela com rolagem horizontal acessível (região nomeada e focável) e legenda para leitores de tela. */
export function Tabela({ legenda, children, className = "" }) {
  return (
    <div className="table-container" role="region" aria-label={legenda} tabIndex={0}>
      <table className={className}>
        <caption className="sr-only">{legenda}</caption>
        {children}
      </table>
    </div>
  );
}
