// Conteúdo e links da página inicial. É AQUI que se edita o que aparece no rodapé.
// Deixe vazio ("") o que ainda não existe: o link simplesmente não é mostrado (nada de endereço inventado).
export const AUTOR = "Mateus Ticami";
export const GITHUB = "https://github.com/Ticami/SEARCHING";
export const LINKEDIN = ""; // ex.: "https://www.linkedin.com/in/seu-perfil"
export const PORTFOLIO = ""; // ex.: "https://seu-site.com.br"

export const PASSOS = [
  {
    titulo: "Coletar",
    texto:
      "Para cada produto, o sistema abre a página da loja, lê o preço no PIX e no cartão em 1x e guarda o que leu como número, em centavos. Onde a loja bloqueia robôs, quem abre a página é a pessoa, com um clique por produto.",
  },
  {
    titulo: "Validar com print",
    texto:
      "Cada leitura traz o print da página no instante da coleta. O título precisa bater com o cadastro e o preço não pode saltar sem motivo; se algo destoa, a leitura fica marcada como suspeita e não entra nas curvas.",
  },
  {
    titulo: "Alertar",
    texto:
      "Quando o preço cai além do limite, chega um e-mail com o valor anterior, o atual, o link e o print anexado. O mesmo preço nunca é avisado duas vezes.",
  },
];

export const DECISOES = [
  {
    titulo: "Coleta assistida em vez de contornar o bloqueio",
    texto:
      "A Magazine Luiza recusa navegadores controlados por programa. Em vez de esconder a automação, a extensão só age quando a pessoa clica em Próximo: uma página por clique, no mínimo 3 segundos entre páginas, só nas lojas permitidas. Se a loja bloqueia, o sistema registra o bloqueio e para.",
  },
  {
    titulo: "O print é a evidência, não enfeite",
    texto:
      "Um preço sem prova vira discussão. Todo registro guarda o print do instante da leitura, e um preço que varia mais de 40% de uma coleta para a outra fica como suspeito até alguém conferir a imagem.",
  },
  {
    titulo: "Permissões negadas por padrão",
    texto:
      "Toda rota da API precisa declarar qual papel pode usá-la; rota sem declaração responde 403, e um teste falha se alguém esquecer. A tela esconde botões, mas quem decide é o servidor.",
  },
  {
    titulo: "Um sistema, dois modos",
    texto:
      "No computador de uma pessoa roda com SQLite e sem login. Hospedado, ganha contas, papéis, 2FA, auditoria e PostgreSQL, e o servidor nunca abre as lojas: a coleta continua no navegador de cada pessoa.",
  },
];
