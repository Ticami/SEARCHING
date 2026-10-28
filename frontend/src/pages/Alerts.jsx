import React, { useEffect, useState } from "react";
import { useAuth } from "../auth.jsx";
import Selo from "../ui/Selo.jsx";
import { CabecalhoPagina, Secao, Tabela } from "../ui/Pagina.jsx";
import { Carregando, ErroDeCarga } from "../ui/Estado.jsx";

const BASES_PRECO = { pix: "PIX", cartao_1x: "Cartão 1x" };
const BASES_COMPARACAO = {
  ultimo: "Último preço válido",
  minimo_n_dias: "Menor preço dos últimos N dias",
  media_n_dias: "Média dos últimos N dias",
};

const fmtData = (iso) =>
  iso ? new Date(iso).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" }) : "—";

async function chamar(url, metodo, corpo) {
  const res = await fetch(url, {
    method: metodo,
    headers: { "Content-Type": "application/json" },
    body: corpo ? JSON.stringify(corpo) : undefined,
  });
  const json = await res.json().catch(() => ({}));
  return { ok: res.ok, json };
}

export default function Alerts() {
  const { pode, modo } = useAuth();
  const [assinados, setAssinados] = useState([]);
  const [listaEmails, setListaEmails] = useState("");
  const [dados, setDados] = useState(null);
  const [regras, setRegras] = useState([]);
  const [cfg, setCfg] = useState({});
  const [msg, setMsg] = useState("");
  const [testando, setTestando] = useState(false);
  const [carregando, setCarregando] = useState(true);
  const [erroCarga, setErroCarga] = useState("");

  const carregar = async () => {
    setErroCarga("");
    try {
      const [a, r] = await Promise.all([fetch("/api/alertas"), fetch("/api/alertas/regras")]);
      if (!a.ok) throw new Error("Não consegui carregar os alertas.");
      const dadosJson = await a.json();
      setDados(dadosJson);
      setCfg(dadosJson.config || {});
      setListaEmails(((dadosJson.destinatarios || {}).configurados || []).join(", "));
      if (modo === "hospedado") {
        const as = await fetch("/api/minhas-assinaturas");
        if (as.ok) setAssinados((await as.json()).produtos || []);
      }
      const regrasJson = await r.json();
      setRegras(Array.isArray(regrasJson) ? regrasJson : []);
    } catch (e) {
      setErroCarga(e.message || "Não foi possível carregar os alertas.");
    } finally {
      setCarregando(false);
    }
  };

  useEffect(() => {
    carregar();
  }, []);

  const salvarConfig = async () => {
    setMsg("");
    const { ok, json } = await chamar("/api/alertas/config", "PUT", cfg);
    setMsg(ok ? json.message : json.error || "Falha ao salvar.");
    if (ok) setCfg(json.config);
  };

  const salvarDestinatarios = async () => {
    setMsg("");
    const { ok, json } = await chamar("/api/alertas/destinatarios", "PUT", { destinatarios: listaEmails });
    setMsg(ok ? json.message : json.error || "Falha ao salvar.");
    if (ok) setListaEmails(json.configurados.join(", "));
  };

  const alternarAssinatura = async (produtoId) => {
    const novos = assinados.includes(produtoId) ? assinados.filter((x) => x !== produtoId) : [...assinados, produtoId];
    const { ok, json } = await chamar("/api/minhas-assinaturas", "PUT", { produtos: novos });
    if (ok) setAssinados(json.produtos);
    else setMsg(json.error || "Não foi possível salvar a assinatura.");
  };

  const testarEmail = async () => {
    setTestando(true);
    setMsg("");
    const { json } = await chamar("/api/alertas/teste", "POST");
    setMsg(json.message || "Sem resposta do servidor.");
    setTestando(false);
    carregar();
  };

  const editarRegra = (id, campo, valor) =>
    setRegras((prev) => prev.map((r) => (r.produto_id === id ? { ...r, [campo]: valor } : r)));

  const salvarRegra = async (r) => {
    setMsg("");
    const { ok, json } = await chamar(`/api/alertas/regras/${r.produto_id}`, "PUT", {
      alerta_pct: r.alerta_pct,
      alerta_base: r.alerta_base,
      alerta_preco_alvo: r.alerta_preco_alvo,
    });
    setMsg(ok ? `Regra de ${r.nome} salva.` : json.error || "Falha ao salvar a regra.");
  };

  const smtp = dados?.smtp;

  return (
    <div className="page">
      <CabecalhoPagina titulo="Alertas de preço" apoio="Um e-mail, com o print da página, quando o preço cai.">
        <button className="btn primary" onClick={testarEmail} disabled={testando || !smtp?.configurado || !pode("admin")}>
          {testando ? "Enviando..." : "Enviar e-mail de teste"}
        </button>
      </CabecalhoPagina>
      {msg && <p className="status" role="status">{msg}</p>}
      {erroCarga && <ErroDeCarga mensagem={erroCarga} onTentar={carregar} />}

      <Secao titulo="E-mail" acoes={carregando ? <Selo>Carregando…</Selo> : <Selo variante={smtp?.configurado ? "ok" : "aviso"}>{smtp?.configurado ? "Configurado" : "Não configurado"}</Selo>}>
        {carregando ? (
          <Carregando />
        ) : smtp?.configurado ? (
          <p className="note">
            Envia de <strong>{smtp.remetente}</strong> para <strong>{smtp.destinatarios.join(", ")}</strong> via {smtp.servidor}.
          </p>
        ) : (
          <>
            <p className="note">{smtp?.motivo}</p>
            <p className="note">
              Copie <code>.env.example</code> para <code>.env</code> na raiz do projeto e preencha. No Gmail, use uma{" "}
              <strong>senha de app</strong> (exige verificação em duas etapas).
            </p>
          </>
        )}
        <label className="stack">
          <span>Destinatários dos alertas (separe por vírgula). Em branco, valem os do arquivo <code>.env</code>.</span>
          <input
            value={listaEmails}
            placeholder={smtp?.destinatarios ? smtp.destinatarios.join(", ") : "gestor@empresa.com, outra@empresa.com"}
            type="text"
            inputMode="email"
            autoComplete="off"
            onChange={(e) => setListaEmails(e.target.value)}
            disabled={!pode("admin")}
          />
        </label>
        <div className="toolbar">
          <button className="btn" onClick={salvarDestinatarios} disabled={!pode("admin")}>
            Salvar destinatários
          </button>
          <span className="note">A senha do e-mail nunca fica no banco: continua só no <code>.env</code>.</span>
        </div>
      </Secao>

      <Secao
        titulo="Regras padrão"
        acoes={
          <label className="row">
            <input
              type="checkbox"
              checked={cfg.alertas_ativos === "1"}
              onChange={(e) => setCfg({ ...cfg, alertas_ativos: e.target.checked ? "1" : "0" })}
            />
            <span>Alertas ativos</span>
          </label>
        }
      >
        <div className="grid-2">
          <label className="stack">
            <span>Queda mínima para avisar (%)</span>
            <input value={cfg.alerta_pct_queda ?? ""} onChange={(e) => setCfg({ ...cfg, alerta_pct_queda: e.target.value })} />
          </label>
          <label className="stack">
            <span>Queda adicional para novo aviso do mesmo produto (%)</span>
            <input value={cfg.alerta_degrau_pct ?? ""} onChange={(e) => setCfg({ ...cfg, alerta_degrau_pct: e.target.value })} />
          </label>
          <label className="stack">
            <span>Preço considerado</span>
            <select value={cfg.alerta_base_preco || "pix"} onChange={(e) => setCfg({ ...cfg, alerta_base_preco: e.target.value })}>
              {Object.entries(BASES_PRECO).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </select>
          </label>
          <label className="stack">
            <span>Comparar com</span>
            <select
              value={cfg.alerta_base_comparacao || "ultimo"}
              onChange={(e) => setCfg({ ...cfg, alerta_base_comparacao: e.target.value })}
            >
              {Object.entries(BASES_COMPARACAO).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </select>
          </label>
          <label className="stack">
            <span>N (dias) das comparações por menor preço / média</span>
            <input value={cfg.alerta_dias_janela ?? ""} onChange={(e) => setCfg({ ...cfg, alerta_dias_janela: e.target.value })} />
          </label>
          <div className="stack">
            <label className="row">
              <input
                type="checkbox"
                checked={cfg.resumo_diario_email === "1"}
                onChange={(e) => setCfg({ ...cfg, resumo_diario_email: e.target.checked ? "1" : "0" })}
              />
              <span>Enviar e-mail de resumo ao fim de cada coleta</span>
            </label>
            <label className="row" style={{ alignItems: "flex-start" }}>
              <input
                type="checkbox"
                checked={cfg.resumo_semanal_email === "1"}
                onChange={(e) => setCfg({ ...cfg, resumo_semanal_email: e.target.checked ? "1" : "0" })}
              />
              <span>Enviar resumo semanal em Excel <span className="note">(agende <code>python -m searching.operacao resumo-semanal</code> uma vez por semana)</span></span>
            </label>
          </div>
        </div>

        <div className="toolbar">
          <button className="btn primary" onClick={salvarConfig} disabled={!pode("admin")}>
            Salvar padrão
          </button>
          <span className="note">Só coletas válidas geram alerta, e o mesmo preço não é avisado duas vezes.</span>
        </div>
      </Secao>

      <Secao titulo="Exceções por produto" acoes={<span className="muted">Em branco, vale o padrão.</span>}>
        <Tabela legenda="Regras de alerta por produto">
          <thead>
            <tr>
              <th>Produto</th>
              <th>Queda mín. (%)</th>
              <th>Comparar com</th>
              <th>Avisar abaixo de (R$)</th>
              {modo === "hospedado" && <th>Receber no meu e-mail</th>}
              <th><span className="sr-only">Ações</span></th>
            </tr>
          </thead>
          <tbody>
            {regras.map((r) => (
              <tr key={r.produto_id}>
                <td>{r.nome}</td>
                <td>
                  <input
                    style={{ width: 80 }}
                    aria-label={`Queda mínima de ${r.nome}`}
                    value={r.alerta_pct ?? ""}
                    onChange={(e) => editarRegra(r.produto_id, "alerta_pct", e.target.value)}
                  />
                </td>
                <td>
                  <select
                    aria-label={`Comparar ${r.nome} com`}
                    value={r.alerta_base || ""}
                    onChange={(e) => editarRegra(r.produto_id, "alerta_base", e.target.value)}
                  >
                    <option value="">Padrão</option>
                    {Object.entries(BASES_COMPARACAO).map(([k, v]) => (
                      <option key={k} value={k}>
                        {v}
                      </option>
                    ))}
                  </select>
                </td>
                <td>
                  <input
                    style={{ width: 110 }}
                    aria-label={`Preço-alvo de ${r.nome}`}
                    placeholder="opcional"
                    value={r.alerta_preco_alvo ?? ""}
                    onChange={(e) => editarRegra(r.produto_id, "alerta_preco_alvo", e.target.value)}
                  />
                </td>
                {modo === "hospedado" && (
                  <td>
                    <input
                      type="checkbox"
                      aria-label={`Receber alertas de ${r.nome} no meu e-mail`}
                      checked={assinados.includes(r.produto_id)}
                      onChange={() => alternarAssinatura(r.produto_id)}
                      disabled={!pode("coletor")}
                    />
                  </td>
                )}
                <td style={{ textAlign: "right" }}>
                  <button className="btn" onClick={() => salvarRegra(r)} disabled={!pode("coletor")} aria-label={`Salvar regra de ${r.nome}`}>
                    Salvar
                  </button>
                </td>
              </tr>
            ))}
            {regras.length === 0 && (
              <tr>
                <td colSpan={6} className="muted">
                  Nenhum produto ativo.
                </td>
              </tr>
            )}
          </tbody>
        </Tabela>
      </Secao>

      <Secao titulo="Alertas enviados">
        <Tabela legenda="Alertas enviados">
          <thead>
            <tr>
              <th>Data</th>
              <th>Produto</th>
              <th className="num">Anterior</th>
              <th className="num">Atual</th>
              <th className="num">Queda</th>
              <th>Situação</th>
            </tr>
          </thead>
          <tbody>
            {(dados?.alertas || []).map((a) => (
              <tr key={a.id}>
                <td className="num" style={{ textAlign: "left" }}>{fmtData(a.enviado_em)}</td>
                <td>{a.produto}</td>
                <td className="price">{a.preco_anterior}</td>
                <td className="price">{a.preco_atual}</td>
                <td className="price">{a.queda_pct > 0 ? `-${String(a.queda_pct).replace(".", ",")}%` : "—"}</td>
                <td title={a.erro || a.destinatario}>
                  {a.sucesso ? <Selo variante="ok">Enviado</Selo> : <Selo variante="erro">Não enviado</Selo>}{" "}
                  <span className="mudo">{a.sucesso ? `para ${a.destinatario}` : a.erro || "erro desconhecido"}</span>
                </td>
              </tr>
            ))}
            {dados && dados.alertas.length === 0 && (
              <tr>
                <td colSpan={6} className="muted">
                  Nenhum alerta ainda.
                </td>
              </tr>
            )}
          </tbody>
        </Tabela>
      </Secao>
    </div>
  );
}
