import React, { useEffect, useMemo, useState } from "react";
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { CabecalhoPagina, Metrica } from "../ui/Pagina.jsx";
import { ESTILO_EIXO, ESTILO_GRADE, ESTILO_TOOLTIP } from "../ui/grafico.js";

const brl = (v) => (v == null ? "—" : v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" }));

// rótulo direto no fim da linha, no lugar de uma legenda separada
const rotuloNoFim = (nome, total) =>
  function RotuloNoFim({ x, y, index }) {
    if (index !== total - 1 || x == null) return null;
    return (
      <text x={x + 8} y={y + 4} style={{ fill: "var(--texto)", fontSize: 12, fontFamily: "var(--fonte-corpo)" }}>
        {nome}
      </text>
    );
  };

export default function Curves() {
  const [dados, setDados] = useState([]);
  const [loading, setLoading] = useState(true);
  const [erro, setErro] = useState("");

  const [modeloSelecionado, setModeloSelecionado] = useState("");
  const [lojaSelecionada, setLojaSelecionada] = useState("TODAS");
  const [de, setDe] = useState(""); // período: AAAA-MM-DD
  const [ate, setAte] = useState("");

  const simplifyModelo = (s) => {
    if (!s) return s;
    const m = String(s).match(/(.{3,}?\b\d{2,4}\s*GB\b)/i);
    return m ? m[1].trim() : String(s).split(",")[0].split(" - ")[0].trim();
  };

  const parseMoneyBR = (s) => {
    if (!s) return null;
    const txt = String(s);
    if (txt.toUpperCase().includes("N/A")) return null;
    let limpo = txt.replace(/[^\d,]/g, "");
    if (!limpo) return null;
    limpo = limpo.replace(/\./g, "").replace(",", ".");
    const v = Number(limpo);
    return Number.isNaN(v) ? null : v;
  };

  const formatDateBR = (s) => {
    if (!s) return "";
    const [date] = String(s).split(" ");
    const [y, m, d] = date.split("-");
    if (!y || !m || !d) return s;
    return `${d}/${m}/${y}`;
  };

  const parseDate = (s) => {
    if (!s) return new Date(0);
    const [date, time] = String(s).split(" ");
    const [y, m, d] = date.split("-").map(Number);
    const [hh = 0, mm = 0, ss = 0] = (time || "").split(":").map(Number);
    return new Date(y, (m || 1) - 1, d || 1, hh, mm, ss);
  };

  useEffect(() => {
    const carregar = async () => {
      try {
        setLoading(true);
        setErro("");
        const res = await fetch("/api/historico");
        const json = await res.json();
        if (!Array.isArray(json)) {
          setErro("Resposta inesperada do backend.");
          setDados([]);
          return;
        }
        setDados(json);
      } catch (e) {
        console.error(e);
        setErro("Erro ao carregar histórico.");
        setDados([]);
      } finally {
        setLoading(false);
      }
    };
    carregar();
  }, []);

  const modelos = useMemo(() => {
    const nomes = dados.map((d) => d.NOME || d.MODELO || "").filter((x) => x && x.trim() !== "");
    const uniq = Array.from(new Set(nomes.map(simplifyModelo)));
    return uniq.sort((a, b) => a.localeCompare(b));
  }, [dados]);

  const lojas = useMemo(() => {
    const nomes = dados.map((d) => d.SITE || d.LOJA || "").filter((x) => x && x.trim() !== "");
    const uniq = Array.from(new Set(nomes));
    return uniq.sort((a, b) => a.localeCompare(b));
  }, [dados]);

  const dataChart = useMemo(() => {
    if (!dados.length) return [];

    const modeloBase = modeloSelecionado || (modelos.length ? modelos[0] : "");

    const filtrados = dados
      .filter((d) => {
        const modeloBruto = d.NOME || d.MODELO || "";
        if (d.STATUS && d.STATUS !== "OK") return false; // leituras suspeitas ou com falha não entram na curva
        const dia = (d.DATA || "").split(" ")[0];
        if ((de && dia < de) || (ate && dia > ate)) return false;
        const modeloSimples = simplifyModelo(modeloBruto);
        if (modeloSimples !== modeloBase) return false;

        if (lojaSelecionada !== "TODAS") {
          const loja = d.SITE || d.LOJA || "";
          if (loja !== lojaSelecionada) return false;
        }
        return true;
      })
      .map((d) => {
        const pixRaw = d.PIX;
        const credRaw = d.CARTAO_DE_CREDITO || d.CREDITO || d.PARCELADO || d.PARCELADO_1X;

        return {
          dataLabel: formatDateBR(d.DATA),
          dataSort: parseDate(d.DATA).getTime(),
          loja: d.SITE || d.LOJA || "",
          pix: d.PIX_CENTAVOS != null ? d.PIX_CENTAVOS / 100 : parseMoneyBR(pixRaw),
          credito: d.CREDITO_CENTAVOS != null ? d.CREDITO_CENTAVOS / 100 : parseMoneyBR(credRaw),
        };
      })
      .filter((r) => r.pix != null || r.credito != null)
      .sort((a, b) => a.dataSort - b.dataSort);

    return filtrados;
  }, [dados, modeloSelecionado, lojaSelecionada, modelos, de, ate]);

  const modeloMostrando = modeloSelecionado || (modelos.length ? modelos[0] : "");
  const precosPix = dataChart.map((r) => r.pix).filter((v) => v != null);
  const ultimoPix = precosPix.length ? precosPix[precosPix.length - 1] : null;

  return (
    <div className="page">
      <CabecalhoPagina titulo="Curvas de preço" apoio={modeloMostrando ? `${modeloMostrando}${lojaSelecionada !== "TODAS" ? ` · ${lojaSelecionada}` : ""}` : undefined} />

      <section className="toolbar" aria-label="Filtros">
        <div>
          <label className="input-label" htmlFor="curva-modelo">Modelo</label>
          <select id="curva-modelo" value={modeloSelecionado || modeloMostrando} onChange={(e) => setModeloSelecionado(e.target.value)}>
            {modelos.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="input-label" htmlFor="curva-loja">Loja</label>
          <select id="curva-loja" value={lojaSelecionada} onChange={(e) => setLojaSelecionada(e.target.value)}>
            <option value="TODAS">Todas as lojas</option>
            {lojas.map((l) => (
              <option key={l} value={l}>
                {l}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="input-label" htmlFor="curva-de">De</label>
          <input id="curva-de" type="date" value={de} max={ate || undefined} onChange={(e) => setDe(e.target.value)} />
        </div>

        <div>
          <label className="input-label" htmlFor="curva-ate">Até</label>
          <input id="curva-ate" type="date" value={ate} min={de || undefined} onChange={(e) => setAte(e.target.value)} />
        </div>
      </section>

      {loading && <p className="note">Carregando histórico...</p>}
      {erro && <p className="status error" role="alert">{erro}</p>}

      {!loading && !erro && !dataChart.length && <p className="note">Nenhum dado encontrado para esse modelo/loja.</p>}

      {!loading && !erro && dataChart.length > 0 && (
        <>
          <section className="metricas" aria-label="Resumo da curva">
            <Metrica destaque rotulo="Último PIX" valor={brl(ultimoPix)} />
            <Metrica rotulo="Menor PIX" valor={brl(precosPix.length ? Math.min(...precosPix) : null)} />
            <Metrica rotulo="Maior PIX" valor={brl(precosPix.length ? Math.max(...precosPix) : null)} />
            <Metrica rotulo="Pontos na curva" valor={dataChart.length} />
          </section>

          <section className="secao" aria-label="Gráfico de preços">
            <p className="chave-grafico" aria-hidden="true">
              <span><i className="quadro linha-ouro" /> PIX</span>
              <span><i className="quadro linha-clara" /> Cartão (1x)</span>
            </p>
            <div
              className="grafico grafico-alto"
              role="img"
              aria-label={`Curva de preço de ${modeloMostrando}: ${dataChart.length} pontos, último PIX ${brl(ultimoPix)}`}
            >
              <ResponsiveContainer>
                <LineChart data={dataChart} margin={{ top: 16, right: 64, left: 8, bottom: 8 }}>
                  <CartesianGrid vertical={false} {...ESTILO_GRADE} />
                  <XAxis dataKey="dataLabel" interval="preserveStartEnd" minTickGap={16} {...ESTILO_EIXO} />
                  <YAxis {...ESTILO_EIXO} width={56} domain={[(min) => Math.floor(min * 0.97), (max) => Math.ceil(max * 1.03)]} />
                  <Tooltip
                    contentStyle={ESTILO_TOOLTIP.conteudo}
                    labelStyle={ESTILO_TOOLTIP.rotulo}
                    cursor={{ stroke: "var(--linha-forte)" }}
                    formatter={(value, name) => [value == null ? "-" : brl(value), name === "pix" ? "PIX" : "Cartão (1x)"]}
                    labelFormatter={(label) => `Data: ${label}`}
                  />
                  <Line type="monotone" dataKey="pix" stroke="var(--ouro)" strokeWidth={2} dot={{ r: 2.5, fill: "var(--ouro)", stroke: "none" }}
                    name="pix" connectNulls isAnimationActive={false} label={rotuloNoFim("PIX", dataChart.length)} />
                  <Line type="monotone" dataKey="credito" stroke="var(--texto-2)" strokeWidth={1.5} strokeDasharray="5 4" dot={false}
                    name="credito" connectNulls isAnimationActive={false} label={rotuloNoFim("Cartão", dataChart.length)} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </section>
        </>
      )}
    </div>
  );
}
