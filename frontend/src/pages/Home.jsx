import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { useAuth } from "../auth.jsx";
import Selo from "../ui/Selo.jsx";
import { CabecalhoPagina, Metrica, Secao, Tabela } from "../ui/Pagina.jsx";
import { ESTILO_EIXO, ESTILO_GRADE, ESTILO_TOOLTIP } from "../ui/grafico.js";
import { ErroDeCarga } from "../ui/Estado.jsx";

const STATUS = [
  ["OK", "Preço lido e conferido.", "Nada a fazer."],
  ["SUSPEITO", "O preço mudou mais de 40% desde a última coleta válida.", "Confira o print. Não gera alerta."],
  ["BLOQUEIO", "A loja recusou o acesso (erro 403 ou verificação).", "Registrado com o print. Nada é forçado."],
  ["LINK QUEBRADO", "O endereço não leva mais a uma página de produto.", "Entra na Revisão de links."],
  ["PRODUTO DIVERGENTE", "A página é de outro produto ou variante.", "Confira o link em Links ou na Revisão."],
  ["PREÇO NÃO ENCONTRADO", "A página abriu, mas o preço não apareceu.", "Use Refazer. Se repetir, o layout da loja mudou."],
  ["INDISPONÍVEL", "Produto sem estoque na loja.", "Sem preço até voltar."],
  ["TIMEOUT / ERRO", "A página demorou demais ou algo inesperado ocorreu.", "O sistema tenta de novo; se falhar, refaça."],
];

const fmtData = (iso) => (iso ? new Date(iso).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" }) : "—");
const fmtDuracao = (s) => (s == null ? "" : s >= 60 ? `${Math.floor(s / 60)} min ${s % 60} s` : `${s} s`);
const simplificar = (s) => {
  if (!s) return s;
  const m = String(s).match(/(.{3,}?\b\d{2,4}\s*GB\b)/i);
  return m ? m[1].trim() : String(s).split(",")[0].split(" - ")[0].trim();
};

function proximasAcoes(saude, totalProdutos) {
  const acoes = [];
  if (totalProdutos === 0) acoes.push({ texto: "Nenhum produto cadastrado. Comece adicionando links.", para: "/app/links", acao: "Cadastrar produtos" });
  if (saude?.links_em_revisao > 0)
    acoes.push({ texto: `${saude.links_em_revisao} link(s) aguardando a sua decisão.`, para: "/app/review", acao: "Abrir Revisão" });
  const ultima = saude?.ultima_execucao;
  const idadeDias = ultima ? (Date.now() - new Date(ultima.iniciada_em).getTime()) / 86400000 : null;
  if (totalProdutos > 0 && (idadeDias == null || idadeDias > 3))
    acoes.push({ texto: ultima ? `A última coleta foi há ${Math.floor(idadeDias)} dias.` : "Ainda não há nenhuma coleta.", para: "/app/assisted", acao: "Coletar agora" });
  if (saude?.alertas?.falhos > 0)
    acoes.push({ texto: `${saude.alertas.falhos} alerta(s) de preço não puderam ser enviados por e-mail.`, para: "/app/alerts", acao: "Conferir e-mail" });
  const comFalha = saude?.produtos_com_falha_na_ultima_coleta?.length || 0;
  if (comFalha > 0) acoes.push({ texto: `${comFalha} produto(s) com erro na última coleta.`, para: "/app/reports", acao: "Ver relatórios" });
  return acoes;
}

/** Coletas por dia (últimos 14 dias com coleta): leituras OK e leituras com falha. */
function coletasPorDia(historico) {
  const dias = new Map();
  for (const h of historico) {
    const dia = String(h.DATA || "").split(" ")[0];
    if (!dia) continue;
    const atual = dias.get(dia) || { dia, ok: 0, falhas: 0 };
    if (!h.STATUS || h.STATUS === "OK") atual.ok += 1;
    else atual.falhas += 1;
    dias.set(dia, atual);
  }
  return [...dias.values()]
    .sort((a, b) => a.dia.localeCompare(b.dia))
    .slice(-14)
    .map((d) => ({ ...d, rotulo: `${d.dia.slice(8, 10)}/${d.dia.slice(5, 7)}` }));
}

export default function Home() {
  const { pode, modo } = useAuth();
  const [saude, setSaude] = useState(null);
  const [links, setLinks] = useState([]);
  const [historico, setHistorico] = useState([]);
  // coleta automática
  const [lojasSel, setLojasSel] = useState([]);
  const [selecionados, setSelecionados] = useState([]);
  const [abrirModelos, setAbrirModelos] = useState(false);
  const [rodando, setRodando] = useState(false);
  const [msg, setMsg] = useState("");
  const [erroResumo, setErroResumo] = useState("");
  const [erroGrafico, setErroGrafico] = useState("");

  const carregarSaude = useCallback(() => {
    setErroResumo("");
    fetch("/api/saude")
      .then(async (r) => {
        const j = await r.json().catch(() => ({}));
        if (!r.ok) throw new Error(j.error || "Não consegui carregar o resumo.");
        setSaude(j);
      })
      .catch((e) => {
        setSaude(null);
        setErroResumo(e.message || "Não consegui falar com o servidor.");
      });
  }, []);

  const carregarDados = useCallback(() => {
    carregarSaude();
    setErroGrafico("");
    fetch("/api/links")
      .then((r) => r.json())
      .then((j) => {
        const lista = Array.isArray(j) ? j : [];
        setLinks(lista);
        setLojasSel(Array.from(new Set(lista.map((l) => l.LOJA).filter(Boolean))));
      })
      .catch(() => setLinks([]));
    fetch("/api/historico")
      .then(async (r) => {
        const j = await r.json().catch(() => null);
        if (!r.ok || !Array.isArray(j)) throw new Error("Não consegui carregar o histórico das coletas.");
        setHistorico(j);
      })
      .catch((e) => {
        setHistorico([]);
        setErroGrafico(e.message || "Não consegui falar com o servidor.");
      });
  }, [carregarSaude]);

  useEffect(() => {
    carregarDados();
  }, [carregarDados]);

  const lojas = Array.from(new Set(links.map((l) => l.LOJA).filter(Boolean)));
  const modelos = Array.from(new Set(links.map((l) => simplificar(l["NOME COMERCIAL"] || "")).filter(Boolean)));
  const porDia = useMemo(() => coletasPorDia(historico), [historico]);

  const coletar = async () => {
    setRodando(true);
    setMsg("Coletando… o Chrome vai abrir na sua tela. Isso pode levar alguns minutos.");
    try {
      const res = await fetch("/api/coletar", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ stores: lojasSel, include: selecionados, exclude: [] }),
      });
      const j = await res.json();
      setMsg(j.message || j.error || "Coleta concluída.");
    } catch {
      setMsg("Não consegui falar com o servidor.");
    } finally {
      setRodando(false);
      carregarSaude();
    }
  };

  const acoes = proximasAcoes(saude, links.length);
  const lojaUnica = saude?.lojas?.length === 1 ? saude.lojas[0] : null;
  const ultima = saude?.ultima_execucao;
  const taxaGeral = saude?.lojas?.length ? Math.round((saude.lojas.reduce((a, l) => a + l.ok, 0) / saude.lojas.reduce((a, l) => a + l.total, 0)) * 1000) / 10 : null;

  return (
    <div className="page">
      <CabecalhoPagina titulo="Início" apoio={`Situação dos últimos ${saude?.periodo_dias || 7} dias`}>
        <Link className="btn primary" to="/app/assisted">Coleta assistida</Link>
        <Link className="btn" to="/app/reports">Relatórios</Link>
      </CabecalhoPagina>

      {erroResumo && <ErroDeCarga mensagem={erroResumo} onTentar={carregarDados} />}

      <section className="metricas" aria-label="Resumo">
        <Metrica
          destaque
          rotulo="Taxa de sucesso"
          valor={taxaGeral == null ? "—" : `${String(taxaGeral).replace(".", ",")}%`}
          detalhe={lojaUnica ? `${lojaUnica.ok} de ${lojaUnica.total} leituras` : saude?.lojas?.length ? `${saude.lojas.length} lojas` : "sem coletas no período"}
        />
        <Metrica
          rotulo="Última coleta"
          valor={<span className="num" style={{ fontSize: "1.25rem" }}>{ultima ? fmtData(ultima.iniciada_em) : "—"}</span>}
          detalhe={
            ultima
              ? `${ultima.ok} de ${ultima.total} ok · ${ultima.origem}${ultima.em_andamento ? " (em andamento)" : ultima.duracao_s != null ? ` · ${fmtDuracao(ultima.duracao_s)}` : ""}`
              : "nenhuma ainda"
          }
        />
        <Metrica
          rotulo="Links em revisão"
          valor={saude?.links_em_revisao ?? "—"}
          detalhe={<Link to="/app/review">abrir Revisão</Link>}
        />
        <Metrica
          rotulo="Alertas enviados"
          valor={saude?.alertas?.enviados ?? "—"}
          detalhe={saude?.alertas?.falhos ? `${saude.alertas.falhos} com falha de envio` : "nenhuma falha"}
        />
      </section>

      {saude && Object.keys(saude.falhas_por_status || {}).length > 0 && (
        <p className="note">
          Falhas no período: {Object.entries(saude.falhas_por_status).map(([s, n]) => `${s.replaceAll("_", " ")} (${n})`).join(", ")}.
        </p>
      )}

      <Secao titulo="O que fazer agora">
        {acoes.length === 0 ? (
          <p className="note">Tudo em dia. Nada pendente.</p>
        ) : (
          <div className="lista-acoes">
            {acoes.map((a) => (
              <div key={a.texto}>
                <span>{a.texto}</span>
                <Link className="btn" to={a.para}>{a.acao}</Link>
              </div>
            ))}
          </div>
        )}
      </Secao>

      <Secao titulo="Coletas por dia">
        {erroGrafico ? (
          <ErroDeCarga mensagem={erroGrafico} onTentar={carregarDados} />
        ) : porDia.length === 0 ? (
          <p className="note">Ainda não há coletas para mostrar.</p>
        ) : (
          <>
            <p className="chave-grafico" aria-hidden="true">
              <span><i className="quadro ouro" /> leituras OK</span>
              <span><i className="quadro cinza" /> leituras com falha</span>
            </p>
            <div className="grafico" role="img" aria-label={`Coletas por dia: ${porDia.map((d) => `${d.rotulo}, ${d.ok} ok e ${d.falhas} com falha`).join("; ")}`}>
              <ResponsiveContainer>
                <BarChart data={porDia} margin={{ top: 8, right: 8, left: -16, bottom: 0 }} barCategoryGap="28%">
                  <CartesianGrid vertical={false} {...ESTILO_GRADE} />
                  <XAxis dataKey="rotulo" interval="preserveStartEnd" minTickGap={16} {...ESTILO_EIXO} />
                  <YAxis allowDecimals={false} {...ESTILO_EIXO} />
                  <Tooltip contentStyle={ESTILO_TOOLTIP.conteudo} labelStyle={ESTILO_TOOLTIP.rotulo} cursor={{ fill: "var(--painel-2)" }}
                    formatter={(v, nome) => [v, nome === "ok" ? "leituras OK" : "com falha"]} />
                  <Bar dataKey="ok" stackId="d" fill="var(--ouro)" isAnimationActive={false} />
                  <Bar dataKey="falhas" stackId="d" fill="var(--mudo)" isAnimationActive={false} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </>
        )}
      </Secao>

      <Secao titulo="Coleta automática">
        <details className="recolhivel">
          <summary>Para lojas que aceitam robô</summary>
          <div className="stack" style={{ marginTop: "var(--e-3)" }}>
            <p className="note">
              Abre o Chrome sozinho, produto por produto, com pausas entre as páginas. <strong>Está sujeita a bloqueio pela loja:</strong> a Magazine
              Luiza recusa este modo (para ela use a Coleta assistida). Depois de dois bloqueios seguidos na mesma loja o sistema para de insistir.
            </p>
            <div className="toolbar">
              <span className="muted">Lojas</span>
              {lojas.length === 0 && <span className="muted">Cadastre produtos em Links.</span>}
              {lojas.map((l) => (
                <label key={l} className="chip">
                  <input
                    type="checkbox"
                    checked={lojasSel.includes(l)}
                    onChange={(e) => setLojasSel((prev) => (e.target.checked ? [...prev, l] : prev.filter((x) => x !== l)))}
                  />
                  <span>{l}</span>
                </label>
              ))}
              <button className="btn ghost" onClick={() => setAbrirModelos((v) => !v)} aria-expanded={abrirModelos}>
                Modelos ({selecionados.length === 0 ? "todos" : selecionados.length})
              </button>
            </div>
            {abrirModelos && (
              <div className="stack">
                <div className="toolbar">
                  <button className="btn ghost" onClick={() => setSelecionados(modelos)}>Selecionar todos</button>
                  <button className="btn ghost" onClick={() => setSelecionados([])}>Limpar</button>
                  <span className="muted">Sem nenhum marcado, todos entram.</span>
                </div>
                <div className="option-grid">
                  {modelos.map((m) => (
                    <label key={m} className="row" style={{ justifyContent: "flex-start" }}>
                      <input
                        type="checkbox"
                        checked={selecionados.includes(m)}
                        onChange={(e) => setSelecionados((prev) => (e.target.checked ? [...prev, m] : prev.filter((x) => x !== m)))}
                      />
                      <span>{m}</span>
                    </label>
                  ))}
                </div>
              </div>
            )}
            <div className="toolbar">
              <button
                className="btn"
                onClick={coletar}
                disabled={rodando || lojasSel.length === 0 || modo === "hospedado" || !pode("admin")}
                title={modo === "hospedado" ? "No modo hospedado a coleta é feita pela extensão (Coleta assistida)." : undefined}
              >
                {rodando ? "Coletando…" : "Iniciar coleta automática"}
              </button>
            </div>
            {msg && <p className="status" role="status">{msg}</p>}
          </div>
        </details>
      </Secao>

      <Secao titulo="Glossário de status" id="status">
        <Tabela legenda="Status de uma coleta e o que fazer em cada caso">
          <thead>
            <tr><th>Status</th><th>O que significa</th><th>O que fazer</th></tr>
          </thead>
          <tbody>
            {STATUS.map(([nome, significa, fazer]) => (
              <tr key={nome}>
                <td><Selo status={nome} /></td>
                <td>{significa}</td>
                <td className="mudo">{fazer}</td>
              </tr>
            ))}
          </tbody>
        </Tabela>
        <p className="note">Nunca existe OK sem um preço válido, e só coletas OK entram nas curvas e podem gerar alerta.</p>
      </Secao>
    </div>
  );
}
