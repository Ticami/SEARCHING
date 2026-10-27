/* Aplica o tema (data-tema em <html>) antes do primeiro desenho, para não piscar o tema errado.
   Escolha salva (localStorage) > preferência do sistema (prefers-color-scheme) > escuro (padrão da marca).
   Fica num arquivo próprio porque o CSP do modo hospedado não aceita script inline. A mesma regra está em src/tema.js. */
(function () {
  var tema = "escuro";
  try {
    var salvo = window.localStorage.getItem("searching_tema");
    if (salvo === "claro" || salvo === "escuro") tema = salvo;
    else if (window.matchMedia && window.matchMedia("(prefers-color-scheme: light)").matches) tema = "claro";
  } catch (e) {
    try {
      if (window.matchMedia && window.matchMedia("(prefers-color-scheme: light)").matches) tema = "claro";
    } catch (e2) { /* fica no escuro */ }
  }
  document.documentElement.setAttribute("data-tema", tema);
})();
