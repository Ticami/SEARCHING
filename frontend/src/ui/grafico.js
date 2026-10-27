// Estilo comum dos gráficos (recharts): poucas cores, só linhas horizontais finas, números em fonte mono, sem legenda grande.
// As cores vêm dos tokens, então acompanham o tema escuro/claro sem JavaScript.
export const ESTILO_EIXO = {
  tick: { fill: "var(--mudo)", fontSize: 11, fontFamily: "var(--fonte-mono)" },
  axisLine: { stroke: "var(--linha-forte)" },
  tickLine: false,
};
export const ESTILO_GRADE = { stroke: "var(--linha)", strokeDasharray: "0" };
export const ESTILO_TOOLTIP = {
  conteudo: {
    background: "var(--painel)", border: "1px solid var(--linha-forte)", borderRadius: 3, boxShadow: "none", color: "var(--texto)",
    fontFamily: "var(--fonte-corpo)", fontSize: 13, padding: "6px 10px",
  },
  rotulo: { color: "var(--mudo)", marginBottom: 2 },
};
