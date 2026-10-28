import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../auth.jsx";
import Icone from "../ui/Icone.jsx";
import { CabecalhoPagina, Secao, Tabela } from "../ui/Pagina.jsx";
import { ErroDeCarga } from "../ui/Estado.jsx";
import { plural } from "../ui/plural.js";

export default function Links() {
  const { pode } = useAuth();
  const [links, setLinks] = useState([]);
  const [novoNome, setNovoNome] = useState("");
  const [novoLink, setNovoLink] = useState("");
  const [novaLoja, setNovaLoja] = useState("");
  const [mensagem, setMensagem] = useState("");
  const [mensagemErro, setMensagemErro] = useState(false);
  const [carregando, setCarregando] = useState(true);
  const [erroCarga, setErroCarga] = useState("");

  const carregar = async () => {
    setCarregando(true);
    setErroCarga("");
    try {
      const res = await fetch("/api/links");
      const data = await res.json().catch(() => null);
      if (res.ok && Array.isArray(data)) {
        setLinks(data);
      } else {
        setLinks([]);
        setErroCarga((data && data.error) || "Não consegui carregar os links.");
      }
    } catch (err) {
      console.error("Falha ao conectar ao backend:", err);
      setLinks([]);
      setErroCarga("Não consegui falar com o servidor.");
    } finally {
      setCarregando(false);
    }
  };

  const adicionar = async () => {
    setMensagemErro(false);
    if (!novoNome || !novoLink) {
      setMensagemErro(true);
      setMensagem("Preencha todos os campos");
      return;
    }
    try {
      const res = await fetch("/api/links", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ nome: novoNome, link: novoLink, loja: novaLoja }),
      });
      const j = await res.json().catch(() => ({}));
      if (!res.ok) {
        // o servidor recusou (duplicado, sem permissão...): mostra o motivo e mantém o que foi digitado
        setMensagemErro(true);
        setMensagem(j.error || "Não foi possível adicionar o link.");
        return;
      }
      setMensagem("Link adicionado!");
      setNovoNome("");
      setNovoLink("");
      setNovaLoja("");
      carregar();
    } catch (e) {
      setMensagemErro(true);
      setMensagem("Falha ao adicionar: não consegui falar com o servidor.");
    }
  };

  useEffect(() => {
    carregar();
  }, []);

  const lojas = ["Magazine Luiza", "Amazon", "Casas Bahia"];

  const inferLoja = (url) => {
    const u = String(url || "").toLowerCase();
    if (u.includes("magazineluiza") || u.includes("magalu")) return "Magazine Luiza";
    if (u.includes("amazon")) return "Amazon";
    if (u.includes("casasbahia")) return "Casas Bahia";
    return "";
  };

  const grupos = {};
  lojas.forEach((l) => {
    grupos[l] = links.filter((x) => (x.LOJA || inferLoja(x.LINK)) === l);
  });

  return (
    <div className="page">
      <CabecalhoPagina titulo="Links" apoio={`${links.length} produto(s) monitorado(s)`}>
        <Link className="btn" to="/app/links/historico">Histórico de trocas de link</Link>
      </CabecalhoPagina>

      {erroCarga && <ErroDeCarga mensagem={erroCarga} onTentar={carregar} />}

      <section className="stack" aria-label="Adicionar produto">
        <form className="form-inline" noValidate onSubmit={(e) => { e.preventDefault(); adicionar(); }}>
          <input
            type="text"
            name="nome"
            autoComplete="off"
            aria-label="Nome do produto"
            placeholder="Nome do produto"
            value={novoNome}
            onChange={(e) => setNovoNome(e.target.value)}
          />
          <input
            type="url"
            name="link"
            autoComplete="off"
            spellCheck={false}
            aria-label="URL do produto"
            placeholder="URL do produto"
            style={{ flex: "1 1 18rem" }}
            value={novoLink}
            onChange={(e) => setNovoLink(e.target.value)}
          />
          <select name="loja" aria-label="Loja" value={novaLoja} onChange={(e) => setNovaLoja(e.target.value)}>
            <option value="">Selecione a loja</option>
            {lojas.map((l) => (
              <option key={l} value={l}>
                {l}
              </option>
            ))}
          </select>
          <button className="btn primary" type="submit" disabled={!pode("admin")}>
            Adicionar
          </button>
        </form>
        {mensagem && <p className={`status${mensagemErro ? " error" : ""}`} role={mensagemErro ? "alert" : "status"}>{mensagem}</p>}
      </section>

      {lojas.map((nomeGrupo) => (
        <Secao key={nomeGrupo} titulo={nomeGrupo} acoes={<span className="muted">{plural(grupos[nomeGrupo].length, "link", "links")}</span>}>
          <Tabela legenda={`Links de ${nomeGrupo}`}>
            <thead>
              <tr>
                <th>Produto</th>
                <th>Link</th>
                <th>Loja</th>
                <th><span className="sr-only">Ações</span></th>
              </tr>
            </thead>
            <tbody>
              {grupos[nomeGrupo].map((l, i) => (
                <RowLink key={`${l.LINK}-${i}`} row={l} onChanged={carregar} />
              ))}
              {grupos[nomeGrupo].length === 0 && (
                <tr>
                  <td colSpan={4} className="muted">
                    {carregando ? "Carregando…" : erroCarga ? "Não foi possível carregar." : "Sem links cadastrados"}
                  </td>
                </tr>
              )}
            </tbody>
          </Tabela>
        </Secao>
      ))}
    </div>
  );
}

function RowLink({ row, onChanged }) {
  const { pode, atribuidos } = useAuth();
  const meu = pode("admin") || (atribuidos || []).includes(row.ID) || atribuidos === null;
  const [edit, setEdit] = React.useState(false);
  const [draft, setDraft] = React.useState({
    nome: row["NOME COMERCIAL"],
    link: row.LINK,
    loja: row.LOJA,
  });

  const salvar = async () => {
    const res = await fetch("/api/links", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        id: row.ID,
        originalNome: row["NOME COMERCIAL"],
        originalLink: row.LINK,
        originalLoja: row.LOJA,
        nome: draft.nome,
        link: draft.link,
        loja: draft.loja,
      }),
    });
    if (!res.ok) {
      const j = await res.json().catch(() => ({}));
      window.alert(j.error || "Não foi possível salvar o link.");
      return;
    }
    setEdit(false);
    onChanged();
  };

  const remover = async () => {
    await fetch("/api/links", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: row.ID, nome: row["NOME COMERCIAL"], link: row.LINK, loja: row.LOJA }),
    });
    onChanged();
  };

  const nome = row["NOME COMERCIAL"];
  return (
    <tr>
      <td>
        {edit ? (
          <input aria-label={`Nome de ${nome}`} value={draft.nome} onChange={(e) => setDraft({ ...draft, nome: e.target.value })} />
        ) : (
          nome
        )}
      </td>
      <td>
        {edit ? (
          <input aria-label={`Link de ${nome}`} value={draft.link} onChange={(e) => setDraft({ ...draft, link: e.target.value })} />
        ) : (
          <a href={row.LINK} target="_blank" rel="noreferrer noopener" aria-label={`Abrir o anúncio de ${nome} (nova aba)`}>
            abrir <Icone nome="externo" tamanho={13} style={{ verticalAlign: "-2px" }} />
          </a>
        )}
      </td>
      <td>
        {edit ? (
          <select aria-label={`Loja de ${nome}`} value={draft.loja} onChange={(e) => setDraft({ ...draft, loja: e.target.value })}>
            <option>Magazine Luiza</option>
            <option>Amazon</option>
            <option>Casas Bahia</option>
          </select>
        ) : (
          row.LOJA
        )}
      </td>
      <td className="acoes-linha" style={{ textAlign: "right", whiteSpace: "nowrap" }}>
        {edit ? (
          <>
            <button className="btn primary" onClick={salvar}>
              Salvar
            </button>
            <button className="btn ghost" onClick={() => setEdit(false)}>
              Cancelar
            </button>
          </>
        ) : (
          <>
            <button className="btn" onClick={() => setEdit(true)} disabled={!pode("coletor") || !meu} aria-label={`Editar ${nome}`}>
              Editar
            </button>
            <button className="btn ghost" onClick={remover} disabled={!pode("admin")} aria-label={`Remover ${nome}`}>
              Remover
            </button>
          </>
        )}
      </td>
    </tr>
  );
}
