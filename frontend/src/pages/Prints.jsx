import React, { useEffect, useRef, useState } from "react";
import Icone from "../ui/Icone.jsx";
import { CabecalhoPagina } from "../ui/Pagina.jsx";
import Selo from "../ui/Selo.jsx";
import { ErroDeCarga } from "../ui/Estado.jsx";
import { useFocoPreso } from "../ui/useFocoPreso.js";
import { plural } from "../ui/plural.js";

const fmtDia = (iso) => {
  const [y, m, d] = String(iso).split("-");
  return y && m && d ? `${d}/${m}/${y}` : iso;
};

const fmtHora = (iso) =>
  iso ? new Date(iso).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" }) : "";

export default function Prints() {
  const [modo, setModo] = useState("data"); // "data" | "produto"
  const [datas, setDatas] = useState([]);
  const [produtos, setProdutos] = useState([]);
  const [dataSel, setDataSel] = useState("");
  const [produtoSel, setProdutoSel] = useState("");
  const [itens, setItens] = useState([]);
  const [carregando, setCarregando] = useState(false);
  const [modalImg, setModalImg] = useState("");
  const [carregandoDatas, setCarregandoDatas] = useState(true);
  const [erroDatas, setErroDatas] = useState("");
  const [erroGaleria, setErroGaleria] = useState("");
  const fecharRef = useRef(null);
  const modalRef = useRef(null);

  const carregarListas = () => {
    setCarregandoDatas(true);
    setErroDatas("");
    fetch("/api/prints-galeria")
      .then(async (r) => {
        const j = await r.json().catch(() => ({}));
        if (!r.ok) throw new Error(j.error || "Não consegui carregar os prints.");
        setDatas(Array.isArray(j.datas) ? j.datas : []);
      })
      .catch((e) => {
        setDatas([]);
        setErroDatas(e.message || "Não consegui falar com o servidor.");
      })
      .finally(() => setCarregandoDatas(false));
    fetch("/api/links")
      .then((r) => r.json())
      .then((j) => setProdutos(Array.isArray(j) ? j : []))
      .catch(() => setProdutos([]));
  };

  useEffect(() => {
    carregarListas();
  }, []);

  const carregar = async (query) => {
    setCarregando(true);
    setErroGaleria("");
    try {
      const res = await fetch(`/api/prints-galeria?${query}`);
      const j = await res.json().catch(() => ({}));
      if (!res.ok) {
        setItens([]);
        setErroGaleria(j.error || "Não consegui carregar os prints.");
        return;
      }
      setItens(Array.isArray(j.itens) ? j.itens : []);
    } catch {
      setItens([]);
      setErroGaleria("Não consegui falar com o servidor.");
    } finally {
      setCarregando(false);
    }
  };

  const escolherData = (d) => {
    setDataSel(d);
    carregar(`data=${encodeURIComponent(d)}`);
  };

  const escolherProduto = (id) => {
    setProdutoSel(id);
    if (id) carregar(`produto_id=${id}`);
    else setItens([]);
  };

  useEffect(() => {
    if (modalImg) document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = "auto";
    };
  }, [modalImg]);

  // Tab fica dentro do modal e o foco volta para a miniatura que o abriu
  useFocoPreso(modalImg, modalRef, () => setModalImg(""));

  const trocarModo = (m) => {
    setModo(m);
    setItens([]);
    setDataSel("");
    setProdutoSel("");
  };

  return (
    <div className="page">
      <CabecalhoPagina titulo="Prints" apoio="A prova de cada leitura: a página como estava no momento da coleta.">
        <div className="toolbar" role="group" aria-label="Agrupar por">
          <button className={`btn chip ${modo === "data" ? "chip-active" : ""}`} aria-pressed={modo === "data"} onClick={() => trocarModo("data")}>
            Por data
          </button>
          <button className={`btn chip ${modo === "produto" ? "chip-active" : ""}`} aria-pressed={modo === "produto"} onClick={() => trocarModo("produto")}>
            Por produto
          </button>
        </div>
      </CabecalhoPagina>

      {modo === "data" && (
        <div className="folders" role="group" aria-label="Datas com prints">
          {carregandoDatas && <p className="note" role="status">Carregando…</p>}
          {erroDatas && <ErroDeCarga mensagem={erroDatas} onTentar={carregarListas} />}
          {!carregandoDatas && !erroDatas && datas.length === 0 && <p className="note">Nenhuma coleta com print encontrada.</p>}
          {datas.map((d) => (
            <button
              key={d.data}
              className={`btn chip ${d.data === dataSel ? "chip-active" : ""}`}
              aria-pressed={d.data === dataSel}
              onClick={() => escolherData(d.data)}
            >
              {fmtDia(d.data)} · {d.com_print}
            </button>
          ))}
        </div>
      )}

      {modo === "produto" && (
        <div className="toolbar">
          <select aria-label="Produto" value={produtoSel} onChange={(e) => escolherProduto(e.target.value)}>
            <option value="">Escolha um produto</option>
            {produtos.map((p) => (
              <option key={p.ID} value={p.ID}>
                {p["NOME COMERCIAL"]}
              </option>
            ))}
          </select>
        </div>
      )}

      {(dataSel || produtoSel) && (
        <section className="gallery" aria-label="Galeria de prints">
          <div className="gallery-header">
            <h2>{modo === "data" ? fmtDia(dataSel) : produtos.find((p) => String(p.ID) === String(produtoSel))?.["NOME COMERCIAL"]}</h2>
            <span className="muted" role="status">{carregando ? "Carregando…" : plural(itens.length, "print", "prints")}</span>
          </div>
          {erroGaleria && <ErroDeCarga mensagem={erroGaleria} />}
          {!carregando && !erroGaleria && itens.length === 0 && <p className="note">Nenhum print para esta escolha.</p>}
          <div className="gallery-grid">
            {itens.map((it) => (
              <figure key={it.id} className="thumb">
                <div className="thumb-title" title={it.produto}>
                  {modo === "data" ? it.produto : fmtHora(it.coletado_em)}
                </div>
                <button
                  type="button"
                  className="thumb-ampliar"
                  onClick={() => setModalImg(it.print_url)}
                  aria-label={`Ampliar o print de ${it.produto}, ${fmtHora(it.coletado_em)}`}
                >
                  <img src={it.print_url} alt={`Print da página de ${it.produto}`} width="240" height="200" loading="lazy" />
                </button>
                <figcaption className="thumb-actions">
                  <div>{it.pix ? <strong className="num">PIX {it.pix}</strong> : <span className="muted">Sem preço</span>}</div>
                  {it.cartao_1x && <div className="muted num">Cartão 1x {it.cartao_1x}</div>}
                  <div className="row" style={{ gap: "var(--e-2)" }}>
                    {modo === "data" && <span className="muted">{fmtHora(it.coletado_em)}</span>}
                    {it.status !== "OK" && <Selo status={it.status} />}
                  </div>
                  <a href={it.print_url} download>
                    <Icone nome="baixar" tamanho={13} style={{ verticalAlign: "-2px" }} /> Baixar
                  </a>
                </figcaption>
              </figure>
            ))}
          </div>
        </section>
      )}

      {modalImg && (
        <div className="modal" onClick={() => setModalImg("")}>
          <div ref={modalRef} className="modal-content" role="dialog" aria-modal="true" aria-label="Print ampliado" onClick={(e) => e.stopPropagation()}>
            <button ref={fecharRef} className="icon-btn close" aria-label="Fechar" onClick={() => setModalImg("")}>
              <Icone nome="fechar" tamanho={22} />
            </button>
            <img src={modalImg} alt="Visualização" />
          </div>
        </div>
      )}
    </div>
  );
}
