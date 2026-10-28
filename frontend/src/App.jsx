import React, { useEffect, useRef, useState } from "react";
import { BrowserRouter as Router, Navigate, NavLink, Route, Routes } from "react-router-dom";
import Home from "./pages/Home";
import Reports from "./pages/Reports";
import Links from "./pages/Links";
import LinkHistory from "./pages/LinkHistory";
import Prints from "./pages/Prints";
import Curves from "./pages/Curves";
import Review from "./pages/Review";
import Alerts from "./pages/Alerts";
import Assisted from "./pages/Assisted";
import Landing from "./pages/Landing";
import { Conta, Login, Usuarios, useAuth } from "./auth.jsx";
import { BotaoSidebar, useSidebarRecolhida } from "./sidebar.jsx";
import { BotaoTema } from "./tema.jsx";
import Icone from "./ui/Icone.jsx";
import { useTituloDaPagina } from "./ui/useTituloDaPagina.js";
import "./styles/global.css";

// Os caminhos antigos (/reports, /curves...) continuam funcionando: redirecionam para /app/...
const CAMINHOS_ANTIGOS = ["reports", "curves", "prints", "links", "links/historico", "review", "alerts", "assisted", "conta", "usuarios"];

// Item do menu: o ícone aparece sempre; com a barra recolhida o texto vira só nome acessível e dica ao passar o mouse.
function Item({ to, end, icone, selo, children, ...resto }) {
  const texto = typeof children === "string" ? children : Array.isArray(children) ? children.join("") : "";
  return (
    <NavLink to={to} end={end} title={texto} className={({ isActive }) => `nav-link ${isActive ? "active" : ""}`} {...resto}>
      <span className="nav-icone"><Icone nome={icone} /></span>
      <span className="nav-texto">{children}</span>
      {selo > 0 && <span className="nav-selo" aria-hidden="true">{selo}</span>}
    </NavLink>
  );
}

function Aplicativo() {
  const { carregando, usuario, modo, pode, sair, precisa2fa } = useAuth();
  const [pendentes, setPendentes] = useState(0);
  const [recolhida, alternarSidebar] = useSidebarRecolhida();
  const conteudoRef = useRef(null);
  useTituloDaPagina(conteudoRef);

  // Contador de links aguardando revisão, mostrado no menu.
  useEffect(() => {
    if (!usuario) return undefined;
    const contar = () =>
      fetch("/api/revisoes")
        .then((r) => r.json())
        .then((j) => setPendentes(Array.isArray(j) ? j.length : 0))
        .catch(() => {});
    contar();
    const t = setInterval(contar, 60000);
    window.addEventListener("revisoes-changed", contar);
    return () => {
      clearInterval(t);
      window.removeEventListener("revisoes-changed", contar);
    };
  }, [usuario]);

  useEffect(() => {
    // remove a chave da antiga tela de senha, se existir no navegador
    try {
      localStorage.removeItem("searching_auth");
    } catch {}
  }, []);

  if (carregando) return null;
  if (!usuario) return <Login />;
  // administrador sem 2FA: só a tela Minha conta, onde ele ativa (o servidor também bloqueia o resto)
  if (precisa2fa) return <div className="layout"><main className="content"><Conta /></main></div>;

  return (
    <div className={`layout${recolhida ? " sidebar-recolhida" : ""}`}>
      <a className="pular" href="#conteudo-principal">Pular para o conteúdo</a>
      <aside className="sidebar">
        <div className="sidebar-header">
          <NavLink to="/" className="marca" aria-label="SEARCHING, página inicial do projeto" title="Página inicial do projeto">
            <span className="logo">SEARCHING</span>
          </NavLink>
          <BotaoSidebar recolhida={recolhida} onAlternar={alternarSidebar} controla="menu-principal" />
        </div>

        <nav id="menu-principal" aria-label="Menu principal">
          <p className="nav-grupo" aria-hidden="true">Monitoramento</p>
          <Item to="/app" end icone="inicio">Início</Item>
          <Item to="/app/reports" icone="relatorios">Relatórios</Item>
          <Item to="/app/curves" icone="curvas">Curvas</Item>
          <Item to="/app/prints" icone="prints">Prints</Item>

          <p className="nav-grupo" aria-hidden="true">Operação</p>
          <Item to="/app/links" icone="links">Links</Item>
          {pode("coletor") && <Item to="/app/assisted" icone="assistida">Coleta assistida</Item>}
          <Item to="/app/review" icone="revisao" selo={pendentes}>
            Revisão{pendentes > 0 ? ` (${pendentes})` : ""}
          </Item>
          <Item to="/app/alerts" icone="alertas">Alertas</Item>

          {modo === "hospedado" && <p className="nav-grupo" aria-hidden="true">Conta</p>}
          {modo === "hospedado" && <Item to="/app/conta" icone="usuario">Minha conta</Item>}
          {modo === "hospedado" && pode("admin") && <Item to="/app/usuarios" icone="usuarios">Usuários</Item>}
          {modo === "hospedado" && (
            <button type="button" onClick={sair} title={`Sair (${usuario.papel})`}>
              <span className="nav-icone"><Icone nome="sair" /></span>
              <span className="nav-texto">Sair ({usuario.papel})</span>
            </button>
          )}
        </nav>

        <footer className="sidebar-rodape">
          <BotaoTema />
        </footer>
      </aside>

      <main className="content" id="conteudo-principal" tabIndex={-1} ref={conteudoRef}>
        <Routes>
          <Route index element={<Home />} />
          <Route path="reports" element={<Reports />} />
          <Route path="curves" element={<Curves />} />
          <Route path="prints" element={<Prints />} />
          <Route path="links" element={<Links />} />
          <Route path="links/historico" element={<LinkHistory />} />
          <Route path="review" element={<Review />} />
          <Route path="alerts" element={<Alerts />} />
          <Route path="assisted" element={pode("coletor") ? <Assisted /> : <Home />} />
          <Route path="conta" element={<Conta />} />
          <Route path="usuarios" element={pode("admin") ? <Usuarios /> : <Home />} />
          <Route path="*" element={<Navigate to="/app" replace />} />
        </Routes>
      </main>
    </div>
  );
}

export default function App() {
  return (
    <Router>
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/app/*" element={<Aplicativo />} />
        {/* link de redefinição de senha enviado por e-mail (modo hospedado) */}
        <Route path="/redefinir" element={<Login />} />
        {CAMINHOS_ANTIGOS.map((c) => (
          <Route key={c} path={`/${c}`} element={<Navigate to={`/app/${c}`} replace />} />
        ))}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Router>
  );
}
