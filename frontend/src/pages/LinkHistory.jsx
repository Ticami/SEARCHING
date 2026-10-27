import React, { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../auth.jsx";
import Icone from "../ui/Icone.jsx";
import { CabecalhoPagina, Tabela } from "../ui/Pagina.jsx";

const fmtData = (iso) => (iso ? new Date(iso).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" }) : "—");
const ORIGEM = { manual: "Manual", automatico: "Automática (recuperação)" };

export default function LinkHistory() {
  const { pode } = useAuth();
  const [itens, setItens] = useState([]);
  const [msg, setMsg] = useState("");
  const [carregando, setCarregando] = useState(true);

  const carregar = useCallback(async () => {
    setCarregando(true);
    try {
      const res = await fetch("/api/links/historico");
      const json = await res.json();
      setItens(Array.isArray(json) ? json : []);
    } catch {
      setMsg("Não foi possível carregar o histórico.");
    }
    setCarregando(false);
  }, []);

  useEffect(() => {
    carregar();
  }, [carregar]);

  const reverter = async (item) => {
    if (!window.confirm(`Voltar o link de "${item.produto}" para o endereço anterior?`)) return;
    const res = await fetch(`/api/links/historico/${item.id}/reverter`, { method: "POST" });
    const json = await res.json().catch(() => ({}));
    setMsg(res.ok ? json.message : json.error || "Não foi possível reverter.");
    if (res.ok) carregar();
  };

  return (
    <div className="page">
      <CabecalhoPagina titulo="Histórico de trocas de link" apoio="Toda troca de endereço, manual ou automática, da mais recente para a mais antiga.">
        <Link className="btn" to="/app/links">Voltar para Links</Link>
      </CabecalhoPagina>
      {msg && <p className="status" role="status">{msg}</p>}

      <Tabela legenda="Trocas de link, da mais recente para a mais antiga">
        <thead>
          <tr>
            <th>Quando</th>
            <th>Produto</th>
            <th>Origem</th>
            <th>Link antigo</th>
            <th>Link novo</th>
            <th className="num">Confiança</th>
            <th><span className="sr-only">Ações</span></th>
          </tr>
        </thead>
        <tbody>
          {itens.map((h) => (
            <tr key={h.id}>
              <td className="num" style={{ textAlign: "left" }}>{fmtData(h.em)}</td>
              <td>{h.produto}</td>
              <td>{ORIGEM[h.origem] || h.origem}{h.motivo ? ` · ${h.motivo}` : ""}</td>
              <td style={{ maxWidth: 240, overflowWrap: "anywhere" }}><a href={h.url_antiga} target="_blank" rel="noreferrer noopener">{h.url_antiga}</a></td>
              <td style={{ maxWidth: 240, overflowWrap: "anywhere" }}><a href={h.url_nova} target="_blank" rel="noreferrer noopener">{h.url_nova}</a></td>
              <td className="num">{h.nota_confianca != null ? `${Math.round(h.nota_confianca * 100)}%` : "—"}</td>
              <td style={{ textAlign: "right" }}>
                <button
                  className="btn"
                  onClick={() => reverter(h)}
                  aria-label={`Reverter a troca de link de ${h.produto} feita em ${fmtData(h.em)}`}
                  disabled={!h.revertivel || !pode("admin")}
                  title={h.revertivel ? "Voltar ao link antigo" : "O produto já usa outro link: só a troca mais recente pode ser revertida"}
                >
                  <Icone nome="atualizar" tamanho={14} /> Reverter
                </button>
              </td>
            </tr>
          ))}
          {!carregando && itens.length === 0 && (
            <tr>
              <td colSpan={7} className="muted">Nenhuma troca de link registrada ainda.</td>
            </tr>
          )}
        </tbody>
      </Tabela>
    </div>
  );
}
