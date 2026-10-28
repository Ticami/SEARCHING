import React, { useEffect, useState } from "react";
import { useAuth } from "../auth.jsx";
import Icone from "../ui/Icone.jsx";
import Selo from "../ui/Selo.jsx";
import { CabecalhoPagina } from "../ui/Pagina.jsx";

const MOTIVOS = {
  LINK_QUEBRADO: "Link quebrado",
  PRODUTO_DIVERGENTE: "Produto divergente",
  PRECO_NAO_ENCONTRADO: "Preço não encontrado",
};

const fmtData = (iso) =>
  iso ? new Date(iso).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" }) : "—";

export default function Review() {
  const { pode } = useAuth();
  const [itens, setItens] = useState([]);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState("");
  const [manual, setManual] = useState({}); // { [revisaoId]: "link colado" }

  const carregar = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/revisoes");
      const json = await res.json();
      setItens(Array.isArray(json) ? json : []);
    } catch (e) {
      setMsg("Não foi possível carregar as revisões.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    carregar();
  }, []);

  const resolver = async (id, acao, url) => {
    setMsg("");
    try {
      const res = await fetch(`/api/revisoes/${id}/resolver`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ acao, url }),
      });
      const j = await res.json();
      setMsg(res.ok ? (acao === "aprovar" ? "Link atualizado. Vale na próxima coleta." : "Produto desativado.") : j.error || "Falha ao resolver.");
      if (res.ok) {
        carregar();
        window.dispatchEvent(new Event("revisoes-changed")); // atualiza o contador do menu
      }
    } catch (e) {
      setMsg("Erro ao conectar ao servidor.");
    }
  };

  return (
    <div className="page">
      <CabecalhoPagina titulo="Revisão de links" apoio="Links que falharam e não puderam ser corrigidos com segurança. Escolha o anúncio certo ou cole um link.">
        <button className="btn" onClick={carregar} disabled={loading}>
          <Icone nome="atualizar" tamanho={15} /> Atualizar
        </button>
      </CabecalhoPagina>
      {msg && <p className="status" role="status">{msg}</p>}

      {!loading && itens.length === 0 && <p className="note">Nenhum link aguardando revisão.</p>}

      {itens.map((r) => (
        <article key={r.id} className="revisao" aria-label={`Revisão de ${r.produto.nome}`}>
          <header className="section-heading">
            <div className="card-title">
              <div className="row">
                <Selo variante="aviso">{MOTIVOS[r.motivo] || r.motivo}</Selo>
                <span className="muted">
                  {r.produto.loja} · desde {fmtData(r.criado_em)}
                  {r.ultima_coleta?.erro_detalhe ? ` · ${r.ultima_coleta.erro_detalhe}` : ""}
                </span>
              </div>
              <h2>{r.produto.nome}</h2>
            </div>
            <button className="btn ghost" disabled={!pode("coletor")} onClick={() => window.confirm("Desativar este produto?") && resolver(r.id, "desativar")}>
              Desativar produto
            </button>
          </header>

          <div className="grid-2">
            <div className="stack">
              <h3 className="titulo-menor">Link atual</h3>
              <a href={r.produto.url_atual} target="_blank" rel="noreferrer noopener" style={{ wordBreak: "break-all" }}>
                {r.produto.url_atual}
              </a>
              {r.ultima_coleta?.print_url && (
                <a href={r.ultima_coleta.print_url} target="_blank" rel="noreferrer noopener" aria-label="Abrir o print da falha em tamanho real">
                  <img src={r.ultima_coleta.print_url} alt="Print da falha" className="print-revisao" width="1280" height="800" />
                </a>
              )}
            </div>

            <div className="stack">
              <h3 className="titulo-menor">Candidatos sugeridos</h3>
              {r.candidatos.length === 0 && <span className="muted">Nenhum candidato seguro foi encontrado.</span>}
              {r.candidatos.map((c) => (
                <div key={c.url} className="candidato stack">
                  <span>{c.titulo}</span>
                  <a href={c.url} target="_blank" rel="noreferrer noopener" style={{ wordBreak: "break-all", fontSize: "var(--t-sm)" }}>
                    {c.url}
                  </a>
                  <div className="toolbar">
                    <Selo variante="aviso">Confiança {Math.round(c.nota * 100)}%</Selo>
                    {c.verificado && <Selo variante="ok">Página confirmada</Selo>}
                    <button className="btn primary" disabled={!pode("coletor")} onClick={() => resolver(r.id, "aprovar", c.url)}>
                      Aprovar este
                    </button>
                  </div>
                </div>
              ))}

              <h3 className="titulo-menor">Colar link manualmente</h3>
              <div className="toolbar">
                <input
                  style={{ flex: 1, minWidth: 220 }}
                  aria-label={`Link para ${r.produto.nome}`}
                  placeholder="https://..."
                  value={manual[r.id] || ""}
                  onChange={(e) => setManual({ ...manual, [r.id]: e.target.value })}
                />
                <button
                  className="btn"
                  disabled={!(manual[r.id] || "").trim()}
                  onClick={() => resolver(r.id, "aprovar", manual[r.id].trim())}
                >
                  Usar este link
                </button>
              </div>
            </div>
          </div>
        </article>
      ))}
    </div>
  );
}
