import React, { useState, useEffect, useMemo, useRef } from "react";
import Icone from "../ui/Icone.jsx";
import { CabecalhoPagina } from "../ui/Pagina.jsx";
import { ErroDeCarga } from "../ui/Estado.jsx";
import { useFocoPreso } from "../ui/useFocoPreso.js";

export default function Reports() {
  const [dados, setDados] = useState([]);
  const [cols, setCols] = useState({
    DATA: true,
    MODELO: true,
    LOJA: true,
    PIX: true,
    CREDITO: true,
  });

  const [datasSelecionadas, setDatasSelecionadas] = useState([]);
  const [modelosSelecionados, setModelosSelecionados] = useState([]);
  const [lojasSelecionadas, setLojasSelecionadas] = useState([]);
  const [entreguesSelecionados, setEntreguesSelecionados] = useState([]);
  const [de, setDe] = useState(""); // período: AAAA-MM-DD
  const [ate, setAte] = useState("");
  const [editingIndex, setEditingIndex] = useState(null);
  const [draftLink, setDraftLink] = useState("");
  const [salvandoLink, setSalvandoLink] = useState(false);
  const [statusMsg, setStatusMsg] = useState("");
  const [carregandoDados, setCarregandoDados] = useState(true);
  const [erroCarga, setErroCarga] = useState("");

  const [filterOpen, setFilterOpen] = useState(null);
  const filterRef = useRef(null);

  const carregar = async () => {
    setCarregandoDados(true);
    setErroCarga("");
    try {
      const res = await fetch("/api/historico");
      const json = await res.json().catch(() => null);
      if (!res.ok || !Array.isArray(json)) {
        setDados([]);
        setErroCarga((json && json.error) || "Não consegui carregar as coletas.");
        return;
      }
      setDados(json.reverse());
    } catch (e) {
      console.error("Erro ao carregar histórico", e);
      setDados([]);
      setErroCarga("Não consegui falar com o servidor.");
    } finally {
      setCarregandoDados(false);
    }
  };

  useEffect(() => {
    carregar();
  }, []);

  const siteFrom = (d) => d.LOJA || d.SITE || "";

  const inferLoja = (url) => {
    const u = String(url || "").toLowerCase();
    if (u.includes("magazineluiza") || u.includes("magalu")) return "Magazine Luiza";
    if (u.includes("amazon")) return "Amazon";
    if (u.includes("casasbahia")) return "Casas Bahia";
    return "";
  };

  const isErroBusca = (d) => {
    const modelo = (d.MODELO || "").trim().toLowerCase();
    const pixRaw = (d.PIX || "").trim().toLowerCase();
    const credRaw = (d.CARTAO_DE_CREDITO || d.CREDITO || d.PARCELADO || "").trim().toLowerCase();
    const modeloErro = ["oops", "oops!", "ops", "ops!", "erro"].includes(modelo);
    const precoErro = ["n/a", "na", ""].includes(pixRaw) && ["n/a", "na", ""].includes(credRaw);
    return modeloErro || precoErro;
  };

  const lojas = useMemo(
    () =>
      Array.from(
        new Set(
          dados
            .map((d) => siteFrom(d))
            .filter(Boolean)
        )
      ).sort(),
    [dados]
  );

  const modelos = useMemo(
    () =>
      Array.from(
        new Set(
          dados
            .map((d) => (d.MODELO || d.NOME || "").trim())
            .filter(Boolean)
        )
      ).sort(),
    [dados]
  );

  const datas = useMemo(
    () =>
      Array.from(
        new Set(
          dados
            .map((d) => (d.DATA || "").split(" ")[0])
            .filter(Boolean)
        )
      ).sort().reverse(),
    [dados]
  );

  const entregues = useMemo(
    () =>
      Array.from(
        new Set(
          dados
            .map((d) => (d.ENTREGUE_POR || "").trim())
            .filter(Boolean)
        )
      ).sort(),
    [dados]
  );

  const filtrados = dados.filter((d) => {
    const modeloAtual = (d.MODELO || d.NOME || "").trim();
    const lojaAtual = siteFrom(d);
    const entregueAtual = (d.ENTREGUE_POR || "").trim();
    const dataRaw = (d.DATA || "").split(" ")[0];

    const dataMatch = datasSelecionadas.length === 0 || datasSelecionadas.includes(dataRaw);
    const modeloMatch = modelosSelecionados.length === 0 || modelosSelecionados.includes(modeloAtual);
    const lojaMatch = lojasSelecionadas.length === 0 || lojasSelecionadas.includes(lojaAtual);
    const entregueMatch = entreguesSelecionados.length === 0 || entreguesSelecionados.includes(entregueAtual);
    const periodoMatch = (!de || dataRaw >= de) && (!ate || dataRaw <= ate);

    return dataMatch && modeloMatch && lojaMatch && entregueMatch && periodoMatch;
  });

  useEffect(() => {
    const onClick = (e) => {
      if (!filterRef.current) return;
      if (!filterRef.current.contains(e.target)) {
        setFilterOpen(null);
      }
    };
    const onKey = (e) => {
      if (e.key === "Escape") setFilterOpen(null);
    };
    if (filterOpen) {
      document.addEventListener("mousedown", onClick);
      document.addEventListener("keydown", onKey);
    }
    return () => {
      document.removeEventListener("mousedown", onClick);
      document.removeEventListener("keydown", onKey);
    };
  }, [filterOpen]);

  // o filtro aberto é um diálogo: Tab fica dentro dele e o foco volta ao botão do filtro ao fechar
  useFocoPreso(filterOpen, filterRef, () => setFilterOpen(null));

  const simplifyModelo = (s) => {
    if (!s) return s;
    const m = s.match(/^(.*?\b\d{2,4}\s*GB\b)/i);
    if (m) return m[1].trim();
    return s.split(/[,|\-]/)[0].trim();
  };

  const formatDateBR = (s) => {
    if (!s) return "";
    const [date] = String(s).split(" ");
    const [y, m, d] = date.split("-");
    if (!y || !m || !d) return s;
    return `${d}-${m}-${y}`;
  };

  const normMoney = (s) => (s || "").replace(/\s+/g, " ").replace(" ,", ",").trim();

  const abrirEdicao = (idx, item) => {
    setEditingIndex(idx);
    setDraftLink(item.LINK || "");
    setStatusMsg("");
  };

  const cancelarEdicao = () => {
    setEditingIndex(null);
    setDraftLink("");
    setStatusMsg("");
  };

  const salvarLink = async (item) => {
    if (!draftLink.trim()) {
      setStatusMsg("Informe um link valido.");
      return;
    }
    setSalvandoLink(true);
    setStatusMsg("");
    try {
      const payload = {
        id: item.PRODUTO_ID,
        originalNome: item.NOME || item.MODELO,
        originalLink: item.LINK,
        originalLoja: siteFrom(item),
        nome: item.NOME || item.MODELO,
        link: draftLink.trim(),
        loja: inferLoja(draftLink) || siteFrom(item),
      };
      const res = await fetch("/api/links", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      setStatusMsg("Link atualizado.");
      setEditingIndex(null);
      setDraftLink("");
      carregar();
    } catch (err) {
      console.error("Erro ao salvar link:", err);
      setStatusMsg("Falha ao salvar o link. Tente novamente.");
    } finally {
      setSalvandoLink(false);
    }
  };

  const exportarCSV = () => {
    if (filtrados.length === 0) return;
    const head = [];
    if (cols.DATA) head.push("DATA");
    if (cols.MODELO) head.push("MODELO");
    if (cols.LOJA) {
      head.push("LOJA");
      head.push("ENTREGUE_POR");
    }
    if (cols.PIX) head.push("PIX");
    if (cols.CREDITO) head.push("CARTAO_DE_CREDITO");

    const rows = filtrados.map((d) => {
      const row = {};
      if (cols.DATA) row.DATA = formatDateBR(d.DATA);
      if (cols.MODELO) row.MODELO = d.MODELO || d.NOME || "";
      if (cols.LOJA) {
        row.LOJA = siteFrom(d);
        row.ENTREGUE_POR = d.ENTREGUE_POR || "";
      }
      if (cols.PIX) row.PIX = normMoney(d.PIX);
      if (cols.CREDITO) row.CARTAO_DE_CREDITO = normMoney(d.CARTAO_DE_CREDITO || d.CREDITO || d.PARCELADO || "");
      return row;
    });

    const esc = (v) => `"${String(v).replaceAll('"', '""')}"`;
    const csv = [head.join(";"), ...rows.map((r) => head.map((h) => esc(r[h] ?? "")).join(";"))].join("\r\n");
    const blob = new Blob(["﻿" + csv], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `relatorio_filtrado_${Date.now()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // Excel gerado pelo servidor: preços numéricos e caminho do print, só das linhas filtradas.
  const exportarExcel = async () => {
    const ids = filtrados.map((d) => d.ID).filter(Boolean);
    if (ids.length === 0) {
      setStatusMsg("Nenhuma linha para exportar.");
      return;
    }
    try {
      const res = await fetch("/api/historico/exportar", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ids }),
      });
      if (!res.ok) {
        const j = await res.json().catch(() => ({}));
        setStatusMsg(j.error || "Falha ao exportar.");
        return;
      }
      const url = URL.createObjectURL(await res.blob());
      const a = document.createElement("a");
      a.href = url;
      a.download = `relatorio_${new Date().toISOString().slice(0, 10)}.xlsx`;
      a.click();
      URL.revokeObjectURL(url);
      setStatusMsg(`${ids.length} linha(s) exportada(s).`);
    } catch (e) {
      setStatusMsg("Erro ao exportar para Excel.");
    }
  };

  const renderFilterMenu = (tipo, valores, selecionados, setSelecionados, labelFn) => {
    if (filterOpen !== tipo) return null;
    const nome = tipo.replace("_", " ").toLowerCase();
    return (
      <div ref={filterRef} className="filter-menu stack" role="dialog" aria-label={`Filtrar ${nome}`}>
        <div className="section-heading">
          <strong>Filtrar {nome}</strong>
          <button className="icon-btn" onClick={() => setFilterOpen(null)} aria-label="Fechar filtro">
            <Icone nome="fechar" tamanho={16} />
          </button>
        </div>
        <div className="toolbar">
          <button className="btn ghost" onClick={() => setSelecionados(valores)}>
            Selecionar todos
          </button>
          <button className="btn ghost" onClick={() => setSelecionados([])}>
            Limpar
          </button>
        </div>
        <div className="stack" style={{ maxHeight: 220, overflow: "auto" }}>
          {valores.map((v) => {
            const checked = selecionados.includes(v);
            return (
              <label key={v} className="row" style={{ justifyContent: "flex-start" }}>
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={(e) =>
                    setSelecionados((prev) => (e.target.checked ? [...prev, v] : prev.filter((x) => x !== v)))
                  }
                />
                <span>{labelFn ? labelFn(v) : v}</span>
              </label>
            );
          })}
          {valores.length === 0 && <span className="muted">Nenhum valor disponível</span>}
        </div>
      </div>
    );
  };

  // cabeçalho de coluna com botão de filtro
  const colunaFiltravel = (tipo, rotulo, valores, selecionados, setSelecionados, labelFn) => (
    <th className="th-filter">
      <div className="row">
        <span>{rotulo}</span>
        <button
          className="icon-btn"
          aria-label={`Filtrar ${rotulo.toLowerCase()}${selecionados.length ? ` (${selecionados.length} selecionado(s))` : ""}`}
          aria-expanded={filterOpen === tipo}
          style={selecionados.length ? { color: "var(--ouro)" } : undefined}
          onClick={(e) => {
            e.stopPropagation();
            setFilterOpen(filterOpen === tipo ? null : tipo);
          }}
        >
          <Icone nome="filtro" tamanho={14} />
        </button>
      </div>
      {renderFilterMenu(tipo, valores, selecionados, setSelecionados, labelFn)}
    </th>
  );

  const nColunas = (cols.DATA ? 1 : 0) + (cols.MODELO ? 1 : 0) + (cols.LOJA ? 2 : 0) + (cols.PIX ? 1 : 0) + (cols.CREDITO ? 1 : 0);

  return (
    <div className="page">
      <CabecalhoPagina titulo="Relatórios" apoio={`${filtrados.length} de ${dados.length} coletas`}>
        <button className="btn" onClick={carregar}>
          <Icone nome="atualizar" tamanho={15} /> Atualizar
        </button>
        <button className="btn" onClick={exportarCSV}>
          Exportar CSV
        </button>
        <button className="btn primary" onClick={exportarExcel}>
          Exportar Excel
        </button>
      </CabecalhoPagina>
      {statusMsg && <p className="status" role="status">{statusMsg}</p>}

      <section className="stack" aria-label="Filtros">
        <div className="toolbar">
          <label className="row">
            <span className="muted">Período</span>
            <input type="date" aria-label="Período: de" value={de} max={ate || undefined} onChange={(e) => setDe(e.target.value)} />
          </label>
          <label className="row">
            <span className="muted">até</span>
            <input type="date" aria-label="Período: até" value={ate} min={de || undefined} onChange={(e) => setAte(e.target.value)} />
          </label>
          {(de || ate) && (
            <button
              className="btn ghost"
              onClick={() => {
                setDe("");
                setAte("");
              }}
            >
              Limpar período
            </button>
          )}
        </div>
        <div className="toolbar" role="group" aria-label="Colunas visíveis">
          <span className="muted">Colunas</span>
          {Object.keys(cols).map((k) => (
            <label key={k} className="chip">
              <input
                type="checkbox"
                checked={cols[k]}
                onChange={(e) =>
                  setCols({
                    ...cols,
                    [k]: e.target.checked,
                  })
                }
              />
              <span>{k === "CREDITO" ? "Cartão" : k.charAt(0) + k.slice(1).toLowerCase()}</span>
            </label>
          ))}
        </div>
      </section>

      {erroCarga && <ErroDeCarga mensagem={erroCarga} onTentar={carregar} />}

      <div className="table-container" role="region" aria-label="Tabela de coletas" tabIndex={0} aria-busy={carregandoDados}>
        <table>
          <thead>
            <tr>
              {cols.DATA && colunaFiltravel("DATA", "Data", datas, datasSelecionadas, setDatasSelecionadas, (d) => formatDateBR(d))}
              {cols.MODELO && colunaFiltravel("MODELO", "Modelo", modelos, modelosSelecionados, setModelosSelecionados, (m) => simplifyModelo(m))}
              {cols.LOJA && colunaFiltravel("LOJA", "Loja", lojas, lojasSelecionadas, setLojasSelecionadas)}
              {cols.LOJA && colunaFiltravel("ENTREGUE_POR", "Entregue por", entregues, entreguesSelecionados, setEntreguesSelecionados)}
              {cols.PIX && <th className="num">PIX</th>}
              {cols.CREDITO && <th className="num">Cartão de crédito</th>}
            </tr>
          </thead>

          <tbody>
            {filtrados.map((item, i) => {
              const erro = isErroBusca(item);
              const chave = item.ID ?? `i${i}`; // chave estável: a linha em edição não troca quando o filtro muda
              const editando = editingIndex === chave;
              const nomeMostrar = erro ? item.NOME || item.MODELO : item.MODELO || item.NOME;
              const creditoValor = normMoney(item.CARTAO_DE_CREDITO || item.CREDITO || item.PARCELADO);
              return (
                <tr key={chave}>
                  {cols.DATA && <td className="num" style={{ textAlign: "left" }}>{formatDateBR(item.DATA)}</td>}
                  {cols.MODELO && <td>{nomeMostrar}</td>}
                  {cols.LOJA && (
                    <>
                      <td>{siteFrom(item)}</td>
                      <td className="mudo">{item.ENTREGUE_POR || ""}</td>
                    </>
                  )}
                  {cols.PIX && (
                    <td className="price">
                      {erro ? (
                        <span className="selo erro">{item.STATUS && item.STATUS !== "OK" ? item.STATUS.replaceAll("_", " ") : "Erro"}</span>
                      ) : (
                        normMoney(item.PIX)
                      )}
                    </td>
                  )}
                  {cols.CREDITO && (
                    <td className="price">
                      {editando ? (
                        <div className="stack" style={{ gap: 6, minWidth: "16rem", textAlign: "left" }}>
                          <input
                            value={draftLink}
                            aria-label="Novo link do produto"
                            onChange={(e) => setDraftLink(e.target.value)}
                            placeholder="Cole o novo link do produto"
                          />
                          <div className="row" style={{ gap: 6 }}>
                            <button className="btn primary" onClick={() => salvarLink(item)} disabled={salvandoLink}>
                              Salvar
                            </button>
                            <button className="btn ghost" onClick={cancelarEdicao} disabled={salvandoLink}>
                              Cancelar
                            </button>
                          </div>
                        </div>
                      ) : erro ? (
                        <div className="row" style={{ justifyContent: "flex-end", gap: 8 }}>
                          <span className="mudo">Erro</span>
                          <button className="btn" onClick={() => abrirEdicao(chave, item)}>
                            Editar link
                          </button>
                        </div>
                      ) : (
                        creditoValor
                      )}
                    </td>
                  )}
                </tr>
              );
            })}
            {filtrados.length === 0 && !erroCarga && (
              <tr>
                <td colSpan={nColunas} className="muted">
                  {carregandoDados ? "Carregando…" : "Nenhum registro encontrado com os filtros atuais."}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
