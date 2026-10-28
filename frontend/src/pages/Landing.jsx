import React, { useState } from "react";
import { Link } from "react-router-dom";
import { BotaoTema } from "../tema.jsx";
import Icone from "../ui/Icone.jsx";
import { AUTOR, DECISOES, GITHUB, LINKEDIN, PASSOS, PORTFOLIO } from "../landing/conteudo.js";
import numeros from "../landing/numeros.json";

const fmt = (n) => Number(n).toLocaleString("pt-BR");

// (arquivo em public/capturas, legenda curta, texto alternativo). As imagens vêm de scripts/gerar_docs.py, com dados fictícios.
const CAPTURAS = [
  ["relatorios", "Relatório", "Tabela de coletas com data, modelo, loja, preço no PIX e no cartão em 1x. Dados fictícios."],
  ["curvas", "Curva de preço", "Gráfico de linhas com a evolução do preço no PIX e no cartão de um modelo ao longo dos dias. Dados fictícios."],
  ["prints", "Print como evidência", "Galeria de prints das páginas da loja, cada um com o preço lido no instante da coleta. Dados fictícios."],
];

function Moldura({ arquivo, legenda, alt, prioridade = false }) {
  return (
    <figure className="lp-moldura">
      <div className="lp-moldura-tela">
        <img src={`/capturas/${arquivo}`} alt={alt} width="1264" height="790" loading={prioridade ? "eager" : "lazy"} decoding="async" />
      </div>
      {legenda && <figcaption>{legenda}</figcaption>}
    </figure>
  );
}

/** A demonstração animada só toca quando a pessoa pede, e dá para pausar (nada de GIF em loop sem controle). */
function DemoAnimada() {
  const [tocando, setTocando] = useState(false);
  return (
    <figure className="lp-moldura lp-moldura-larga">
      <div className="lp-moldura-tela">
        <img
          src={tocando ? "/capturas/demonstracao.gif" : "/capturas/demonstracao-parada.png"}
          alt={
            tocando
              ? "Gravação do aplicativo: relatório, curva de preço, galeria de prints e coleta assistida, em sequência."
              : "Primeiro quadro da demonstração: a tela Início do aplicativo, com a taxa de sucesso e o gráfico de coletas por dia. Dados fictícios."
          }
          width={tocando ? "880" : "1264"}
          height={tocando ? "560" : "790"}
          loading="lazy"
          decoding="async"
        />
      </div>
      <figcaption className="row">
        <button type="button" className="btn" aria-pressed={tocando} onClick={() => setTocando((v) => !v)}>
          {tocando ? "Pausar demonstração" : "Reproduzir demonstração"}
        </button>
        <span>O aplicativo em uso, do relatório ao print que prova o preço</span>
      </figcaption>
    </figure>
  );
}

export default function Landing() {
  const n = numeros;
  const embaixo = [
    ["Várias pessoas, três papéis", `Administrador, coletor e leitor. As permissões são conferidas no servidor, rota por rota: são ${fmt(n.rotas_da_api)} rotas na API, todas com a política declarada.`],
    ["Contas com cuidado de produção", "Senhas com Argon2id, 2FA por aplicativo autenticador (obrigatório para administrador), bloqueio por tentativas, sessões que dá para encerrar e uma trilha de auditoria de quem fez o quê."],
    ["Extensão Manifest V3", `Versão ${n.extensao_versao} para Chrome e Edge, com ${n.extensao_permissoes} permissões declaradas, token por usuário que pode ser revogado e servidor fixado em HTTPS.`],
    ["Coleta assistida", "Um clique humano por página. O intervalo mínimo de 3 segundos e o limite por loja são impostos também pelo servidor, e a extensão só navega nas lojas permitidas."],
    ["Dados e implantação", `SQLite no computador de uma pessoa e PostgreSQL quando hospedado, em ${n.tabelas} tabelas. Docker Compose com HTTPS, backup e restauração, logs em JSON.`],
    ["Testes", `${fmt(n.testes_backend)} testes no backend e ${fmt(n.testes_interface)} na interface, mais ${n.roteiros_e2e} roteiros ponta a ponta que carregam a extensão num Chrome de verdade contra uma loja simulada.`],
  ];

  return (
    <div className="landing">
      <a className="pular" href="#conteudo">Pular para o conteúdo</a>

      <header className="lp-topo">
        <Link to="/" className="lp-marca" aria-label="SEARCHING, início">SEARCHING</Link>
        <nav aria-label="Seções da página" className="lp-nav">
          <a href="#como-funciona">Como funciona</a>
          <a href="#por-baixo">Por baixo</a>
          <a href="#decisoes">Decisões</a>
        </nav>
        <div className="lp-topo-acoes">
          <BotaoTema comTexto={false} className="btn-tema btn-tema-icone" />
          <Link className="btn" to="/app">Abrir o aplicativo</Link>
        </div>
      </header>

      <main id="conteudo">
        <section className="lp-hero" aria-labelledby="titulo-principal">
          <div className="lp-hero-texto">
            <h1 id="titulo-principal">Preço sem prova é palpite.</h1>
            <p className="lp-lead">
              O SEARCHING lê o preço dos produtos nas lojas, guarda um print da página no momento da leitura e só avisa quando a queda é real.
            </p>
            <div className="lp-botoes">
              <Link className="btn primary grande" to="/app">
                Abrir o aplicativo <Icone nome="seta" />
              </Link>
              <a className="btn grande" href="#demonstracao">Ver demonstração</a>
            </div>
          </div>
          <Moldura arquivo="relatorios.png" alt={CAPTURAS[0][2]} legenda="Relatório de coletas, com dados fictícios" prioridade />
        </section>

        <section id="demonstracao" className="lp-secao" aria-labelledby="t-demo">
          <header className="lp-secao-cab">
            <h2 id="t-demo">Demonstração</h2>
            <p>Dados fictícios, gerados pelo próprio projeto. Nada aqui é de uma loja de verdade.</p>
          </header>
          <DemoAnimada />
          <div className="lp-capturas">
            {CAPTURAS.map(([arquivo, legenda, alt]) => (
              <Moldura key={arquivo} arquivo={`${arquivo}.png`} legenda={legenda} alt={alt} />
            ))}
          </div>
        </section>

        <section id="como-funciona" className="lp-secao" aria-labelledby="t-como">
          <header className="lp-secao-cab">
            <h2 id="t-como">Como funciona</h2>
          </header>
          <ol className="lp-passos">
            {PASSOS.map((p, i) => (
              <li key={p.titulo}>
                <span className="lp-passo-num" aria-hidden="true">{i + 1}</span>
                <div>
                  <h3>{p.titulo}</h3>
                  <p>{p.texto}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>

        <section id="por-baixo" className="lp-secao" aria-labelledby="t-baixo">
          <header className="lp-secao-cab">
            <h2 id="t-baixo">O que tem por baixo</h2>
            <p>Números contados no repositório em {new Date(n.gerado_em + "T12:00:00").toLocaleDateString("pt-BR")}.</p>
          </header>
          <div className="lp-numeros">
            {[
              [fmt(n.testes_backend), "testes no backend"],
              [fmt(n.testes_interface), "testes de interface"],
              [fmt(n.rotas_da_api), "rotas na API, todas com permissão declarada"],
              [fmt(n.linhas_python), "linhas de Python no servidor"],
            ].map(([valor, rotulo]) => (
              <div key={rotulo} className="metrica">
                <span className="valor num-serif">{valor}</span>
                <span className="rotulo">{rotulo}</span>
              </div>
            ))}
          </div>
          <dl className="lp-lista">
            {embaixo.map(([titulo, texto]) => (
              <div key={titulo}>
                <dt>{titulo}</dt>
                <dd>{texto}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section id="decisoes" className="lp-secao" aria-labelledby="t-decisoes">
          <header className="lp-secao-cab">
            <h2 id="t-decisoes">Decisões técnicas</h2>
          </header>
          <ul className="lp-decisoes">
            {DECISOES.map((d) => (
              <li key={d.titulo}>
                <h3>{d.titulo}</h3>
                <p>{d.texto}</p>
              </li>
            ))}
          </ul>
        </section>
      </main>

      <footer className="lp-rodape">
        <div>
          <p className="lp-rodape-nome">{AUTOR}</p>
          <p className="muted">Projeto de portfólio. Código aberto no GitHub.</p>
        </div>
        <nav aria-label="Links do autor" className="lp-rodape-links">
          <a href={GITHUB} target="_blank" rel="noreferrer noopener">GitHub do projeto <Icone nome="externo" tamanho={14} /></a>
          {LINKEDIN && <a href={LINKEDIN} target="_blank" rel="noreferrer noopener">LinkedIn <Icone nome="externo" tamanho={14} /></a>}
          {PORTFOLIO && <a href={PORTFOLIO} target="_blank" rel="noreferrer noopener">Portfólio <Icone nome="externo" tamanho={14} /></a>}
          <Link to="/app">Abrir o aplicativo</Link>
        </nav>
      </footer>
    </div>
  );
}
