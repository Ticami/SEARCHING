import React from "react";

// Ícones de linha, traço uniforme de 1,5 (viewBox 24). Desenhados aqui, sem biblioteca. São decorativos: o nome acessível
// fica no texto ou no aria-label do botão/link que os contém.
const CAMINHOS = {
  inicio: <><path d="M3 11.5 12 4l9 7.5" /><path d="M5.5 10v9.5h13V10" /><path d="M10 19.5v-5h4v5" /></>,
  relatorios: <><rect x="3.5" y="4.5" width="17" height="15" /><path d="M3.5 9.5h17M3.5 14.5h17M9.5 4.5v15" /></>,
  curvas: <><path d="M3.5 4v16h17" /><path d="m7 15 4-5 3 3 5-6" /></>,
  prints: <><rect x="3.5" y="4.5" width="17" height="15" /><circle cx="9" cy="10" r="1.5" /><path d="m3.5 17 5-4.5 4 3.5 3-2.5 5 4" /></>,
  links: <><path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1" /><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1" /></>,
  assistida: <path d="m5 4 6.5 15 2.2-6.3L20 10.5 5 4Z" />,
  alertas: <><path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 2h-15L6 16.5Z" /><path d="M10 21h4" /></>,
  revisao: <><path d="M4 6.5h9M4 12h6M4 17.5h9" /><path d="m14.5 14.5 2.5 2.5 4-5" /></>,
  usuario: <><circle cx="12" cy="8.5" r="3.5" /><path d="M5 20c.8-3.8 3.6-5.5 7-5.5s6.2 1.7 7 5.5" /></>,
  usuarios: <><circle cx="9" cy="8.5" r="3" /><path d="M3 19.5c.6-3.3 3-5 6-5s5.4 1.7 6 5" /><path d="M15.5 5.7a3 3 0 0 1 0 5.6M17 14.8c2 .5 3.6 2 4 4.7" /></>,
  sair: <><path d="M9 4.5H5v15h4" /><path d="M14 8.5 18 12l-4 3.5M18 12H9.5" /></>,
  sol: <><circle cx="12" cy="12" r="4" /><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6 7 7M17 17l1.4 1.4M5.6 18.4 7 17M17 7l1.4-1.4" /></>,
  lua: <path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5Z" />,
  recolher: <path d="m11 7-5 5 5 5M18 7l-5 5 5 5" />,
  expandir: <path d="m6 7 5 5-5 5M13 7l5 5-5 5" />,
  seta: <path d="M4 12h15M13 6l6 6-6 6" />,
  externo: <path d="M14 4h6v6M20 4l-9 9M18 14v5H5V6h5" />,
  baixar: <path d="M12 4v11M7 11l5 5 5-5M5 20h14" />,
  fechar: <path d="m6 6 12 12M18 6 6 18" />,
  filtro: <path d="M4 5h16l-6 8v5l-4 2v-7L4 5Z" />,
  atualizar: <path d="M20 11a8 8 0 1 0-2.3 5.7M20 5v6h-6" />,
  aviso: <><path d="M12 4 3 19.5h18L12 4Z" /><path d="M12 10v4.5M12 17.2v.3" /></>,
  check: <path d="m5 12.5 4.5 4.5L19 7" />,
  camera: <><path d="M4 8h3l1.5-2.5h7L17 8h3v11H4V8Z" /><circle cx="12" cy="13" r="3.2" /></>,
  escudo: <path d="M12 3.5 5 6v5.5c0 4.2 2.8 7.4 7 9 4.2-1.6 7-4.8 7-9V6l-7-2.5Z" />,
  teste: <><path d="M9 3.5h6M10 3.5v6L5 19a1.5 1.5 0 0 0 1.3 2h11.4A1.5 1.5 0 0 0 19 19l-5-9.5v-6" /><path d="M7.5 15h9" /></>,
  caixa: <><path d="M3.5 7.5 12 3l8.5 4.5v9L12 21l-8.5-4.5v-9Z" /><path d="m3.5 7.5 8.5 4.5 8.5-4.5M12 12v9" /></>,
};

export default function Icone({ nome, tamanho = 18, ...resto }) {
  return (
    <svg
      width={tamanho}
      height={tamanho}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      {...resto}
    >
      {CAMINHOS[nome] || null}
    </svg>
  );
}

export const NOMES_DE_ICONES = Object.keys(CAMINHOS);
