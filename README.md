# SEARCHING

[![Testes](https://github.com/Ticami/SEARCHING/actions/workflows/tests.yml/badge.svg)](https://github.com/Ticami/SEARCHING/actions/workflows/tests.yml)
![Python](https://img.shields.io/badge/Python-3.12-3776AB?logo=python&logoColor=white)
![Flask](https://img.shields.io/badge/Flask-3-000000?logo=flask)
![React](https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=black)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16-4169E1?logo=postgresql&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-compose-2496ED?logo=docker&logoColor=white)
![Chrome Extension](https://img.shields.io/badge/Extens%C3%A3o-Manifest%20V3-4285F4?logo=googlechrome&logoColor=white)

**Monitor de preços com evidência em print.** Lê o preço de produtos em lojas on-line, guarda a foto da página no instante da leitura, valida o resultado e avisa por e-mail quando o preço realmente cai.

![Demonstração da interface](docs/demo.gif)

> Todas as imagens usam **dados fictícios** de uma "Loja Demo". Nenhum dado, preço ou print real é publicado.

**Sumário:** [O problema](#o-problema) · [Funcionalidades](#funcionalidades) · [Telas](#telas) · [Arquitetura](#arquitetura) · [Decisões de engenharia](#decisões-de-engenharia) · [Qualidade e segurança](#qualidade-e-segurança) · [Como rodar](#como-rodar) · [Limitações](#limitações-conhecidas)

## O problema

Em um contexto de pricing era preciso acompanhar o preço de celulares em lojas concorrentes e **guardar prova visual da página**, algo que a solução terceirizada não entregava. Fazer isso à mão não escala, e coletas automáticas costumam falhar em silêncio: o anúncio muda de endereço, a página muda de layout e o dado sai vazio sem ninguém perceber.

O foco do SEARCHING é a **confiabilidade** do dado:

- cada leitura recebe um status explícito, e **nunca há `OK` sem um preço válido**;
- link quebrado é **recuperado automaticamente** só quando há certeza de que é o mesmo produto;
- o que foge do esperado (salto de preço, página de bloqueio, produto trocado) é marcado e **não gera alerta falso**;
- todo resultado, bom ou ruim, fica registrado com o print.

## O projeto em números

| 323 testes de backend | 99 testes de interface | 2 roteiros ponta a ponta com Chrome real | 65 rotas de API, todas com política de acesso | 17 tabelas |
|:-:|:-:|:-:|:-:|:-:|

Contados a partir do próprio repositório por [`scripts/gerar_numeros.py`](scripts/gerar_numeros.py).

## Funcionalidades

| | |
|---|---|
| **Coleta automática** | Um adaptador por loja lê título, vendedor, preço PIX e cartão 1x e tira o print pelo próprio navegador, com retentativas e pausas entre páginas. |
| **Coleta assistida** | Para lojas que recusam robôs: uma extensão própria do Chrome/Edge lê a página que a pessoa abre (um clique por produto) e envia preços e print. |
| **Validação** | `OK`, `SUSPEITO`, `LINK_QUEBRADO`, `PRODUTO_DIVERGENTE`, `PRECO_NAO_ENCONTRADO`, `INDISPONIVEL`, `BLOQUEIO`, `TIMEOUT` e `ERRO_INESPERADO`. |
| **Recuperação de links** | Nota de confiança com regras que impedem trocar de variante; o que é ambíguo vai para uma fila de revisão humana, com histórico e reversão. |
| **Alertas** | E-mail com preço anterior e atual, percentual, link e **print anexado**, sem repetir o mesmo preço; assinaturas por usuário e resumo semanal em Excel. |
| **Análise** | Relatórios filtráveis, curvas de preço, galeria de prints, exportação para Excel e painel de saúde das coletas. |
| **Multiusuário** | Papéis `admin`, `coletor` e `leitor`, 2FA, sessões ativas, auditoria, tokens por usuário e divisão do trabalho de coleta entre pessoas. |
| **Operação** | Docker Compose com PostgreSQL e HTTPS (Caddy), backup e restauração, migração de banco, logs estruturados e retenção de prints. |

## Telas

Interface em React com identidade própria (preto e dourado), temas escuro e claro, contraste WCAG AA conferido por script, navegação por teclado e layout para celular.

![Página inicial](docs/landing.png)

| Início, tema escuro | Início, tema claro |
|---|---|
| ![Início escuro](docs/inicio.png) | ![Início claro](docs/inicio-claro.png) |

**Relatórios**, com filtros por coluna e exportação:

![Relatórios](frontend/public/capturas/relatorios.png)

| Curvas de preço | Revisão de links |
|---|---|
| ![Curvas](docs/curvas.png) | ![Revisão de links](docs/revisao.png) |

**Coleta assistida:** o resultado se preenche sozinho a cada "Próximo" (imagem do teste ponta a ponta, contra uma loja simulada).

![Coleta assistida](docs/assistida.png)

## Arquitetura

O mesmo código roda em dois modos. No **local**, uma pessoa usa tudo no próprio computador (SQLite, sem login, apenas `127.0.0.1`). No **hospedado**, há contas e PostgreSQL, e **o servidor nunca acessa as lojas**: a navegação acontece no navegador de cada pessoa.

```mermaid
flowchart LR
    subgraph PC["Computador de cada pessoa"]
        UI["Interface React"]
        EXT["Extensão Chrome/Edge<br/>(Manifest V3)"]
        LOJA["Página da loja"]
        EXT -->|"lê e tira o print<br/>(1 clique = 1 página)"| LOJA
    end
    subgraph SRV["Servidor (local ou hospedado)"]
        API["API Flask<br/>blueprints + política por rota"]
        CORE["Validação, recuperação<br/>de links e alertas"]
        DB[("SQLite ou PostgreSQL")]
        PR[("Prints")]
        API --> CORE --> DB
        CORE --> PR
    end
    AUTO["Coleta automática<br/>Selenium (só no modo local)"] --> CORE
    UI -->|"sessão + CSRF"| API
    EXT -->|"token por usuário"| API
    CORE -->|"e-mail com print"| MAIL["SMTP"]
```

```
backend/searching/
  adapters/   um módulo por loja (contrato único; seletores isolados)
  core/       coleta, status, validação de título e preço, trava de execução
  links/      recuperação de links e nota de confiança
  alerts/     regras de queda, e-mail, destinatários e resumo semanal
  auth/       contas, sessões, tokens, 2FA, limites e política de cada rota
  web/        rotas da API, um blueprint por assunto
  db/         modelos SQLAlchemy e migrações
backend/tests/   testes (pytest) com trechos de páginas como fixtures
frontend/        React + Vite, com testes em Vitest + Testing Library
extensao/        extensão da coleta assistida
scripts/         demonstração, testes ponta a ponta, números e imagens
docs/            desenho do multiusuário e guia de implantação
```

## Decisões de engenharia

**Coleta assistida em vez de burlar o bloqueio.** Uma das lojas recusa navegadores controlados por programa. Em vez de esconder a automação, o sistema mudou o fluxo: a extensão só age quando a pessoa clica, abre uma página por vez, respeita 3 segundos de intervalo (imposto também pelo servidor), há limite por loja e, após dois bloqueios seguidos, a coleta para. Não existe "Coletar tudo", de propósito.

**Nunca trocar o produto errado.** Ao recuperar um link, marca, modelo, armazenamento e variante (`FE`, `Ultra`, `Edge`, `+`) são regras eliminatórias: um S25 não vira S25 Ultra. A troca automática exige nota ≥ 0,90, página aberta com preço e nenhum rival quase empatado.

**Preço como número, com rastro.** O projeto começou em CSV, com preços em texto e status `OK` mesmo vazios. A migração para SQLite guarda **centavos como inteiro**, o texto bruto lido e o histórico de trocas, e reclassifica os registros inválidos.

**Teste com a página real.** Os testes com HTML sintético passavam, mas uma página real mostrou que o cartão 1x aparece como **"01x"** e o vendedor usa outro seletor: os dois campos sairiam sempre vazios. Hoje um recorte do layout real é fixture de regressão.

**Permissões negadas por padrão.** Cada rota declara quem pode usá-la em um único arquivo. Rota sem declaração responde 403 e um teste falha. A tela esconde botões, mas quem decide é o servidor.

**Leitura de página como função pura.** O adaptador recebe HTML e devolve dados, então é testável sem navegador e serve igualmente à coleta automática e à extensão.

Detalhes em [`docs/DESENHO_MULTIUSUARIO.md`](docs/DESENHO_MULTIUSUARIO.md).

## Qualidade e segurança

- **CI** no GitHub Actions: testes do backend (Windows), testes e build da interface e checagem de sintaxe da extensão.
- **Ponta a ponta** com Chrome real e loja simulada: instalação da extensão, pareamento, captura, bloqueio, nova tentativa e encerramento, nos modos local e hospedado.
- **Autenticação:** Argon2id, cookie `HttpOnly`/`Secure`/`SameSite`, CSRF, bloqueio por tentativas, recuperação de senha, 2FA (obrigatório para administradores) e sessões revogáveis.
- **API:** deny by default, limite de requisições, proteção contra DNS rebinding e `Origin` de terceiros, CSP e auditoria.
- **Extensão:** token por usuário (só o hash é guardado) e revogável, servidor fixado em HTTPS, lista opcional de ids e versão mínima.
- **Privacidade:** prints exigem login, podem ser recortados no topo e têm retenção configurável. Credenciais ficam só no `.env`.

### Verificação com o Last Filter

Antes de publicar, o repositório foi verificado com o [Last Filter](https://github.com/Ticami/last-filter), uma CLI própria que audita segredos, segurança do código, cadeia de suprimentos (CI e dependências) e o README:

```bash
pip install git+https://github.com/Ticami/last-filter.git
last-filter check . --history
```

Resultado da execução de 02/12/2026: **nenhum segredo** no código nem em todo o histórico do git, e **nenhum achado de severidade alta ou média**. Foram 14 avisos de severidade baixa; 2 já foram corrigidos (permissões do workflow e licença no README) e 12 seguem pendentes:

- **Limite de tentativas no login e no 2FA (4):** hoje valem o limitador geral por usuário/IP (120 escritas por minuto) e o bloqueio de conta após falhas; um limite específico por rota de login ainda não existe.
- **GitHub Actions (4 sem versão fixada por commit):** fixar cada ação por SHA continua pendente. A permissão mínima (`contents: read`) já foi adicionada ao workflow.
- **Dependências (3 arquivos sem versões exatas, 1 aviso de ausência de Dependabot):** as dependências usam faixas de versão; fixar e automatizar as atualizações continua pendente.
- **Já corrigidos (2):** permissões do workflow e a seção "Licença" no fim do README.

A seção "Limites e o que revisar manualmente" foi gerada pela própria CLI a partir do que o projeto realmente tem (rotas por id, 2FA, tokens, banco de dados...).

## Como rodar

Requisitos: **Python 3.11+**, **Node.js 18+** e **Google Chrome**.

### Demonstração (recomendado; não acessa nenhuma loja)

```bash
scripts\iniciar_demo.bat
```

Gera 14 dias de histórico fictício (quedas, bloqueios, links corrigidos e em revisão, alertas e prints) num banco separado e abre a interface.

### Uso normal (Windows)

```bash
iniciar_searching.bat
```

Cria o ambiente, instala as dependências e abre http://localhost:5173. A raiz (`/`) apresenta o projeto e o aplicativo fica em `/app`. Cadastre os produtos em **Links**.

<details>
<summary><b>Coleta automática e assistida</b></summary>

```bash
cd backend
python -m searching.run                                # todos os produtos ativos
python -m searching.run --loja magalu                  # só uma loja
```

Para a coleta assistida, carregue a pasta `extensao` em `chrome://extensions` (Modo do desenvolvedor → **Carregar sem compactação**), abra **Coleta assistida** e clique em **Começar**. Guia: [`extensao/README.md`](extensao/README.md).

</details>

<details>
<summary><b>Alertas por e-mail e resumo semanal</b></summary>

Copie `.env.example` para `.env`, preencha o SMTP (no Gmail, use uma senha de app) e envie o e-mail de teste na tela **Alertas**. Destinatários são editáveis pela interface. O resumo semanal é ligado em **Alertas** e agendado com `python -m searching.operacao resumo-semanal`.

</details>

<details>
<summary><b>Modo hospedado (várias pessoas, HTTPS)</b></summary>

```bash
cp deploy/hospedado.env.example deploy/hospedado.env     # domínio, senha do banco e SMTP
docker compose --env-file deploy/hospedado.env up -d --build
docker compose exec app python -m searching.usuarios criar-admin --email voce@exemplo.com
```

Variáveis de ambiente, PostgreSQL, backup, logs e lista de verificação: [`docs/IMPLANTACAO.md`](docs/IMPLANTACAO.md).

</details>

<details>
<summary><b>Testes</b></summary>

```bash
cd backend
pip install -r requirements-dev.txt
pytest
```

```bash
cd frontend
npm install
npm test
```

Ponta a ponta: `python scripts/e2e_assistida.py` (e `--hospedado`). Abre janelas do Chrome e baixa o Chrome for Testing na primeira vez.

</details>

## Limitações conhecidas

- **Anti-bot.** A coleta automática não passa pelo bloqueio da Magazine Luiza e não tenta contornar. A coleta assistida resolve, mas não escala para centenas de produtos; para volume, o caminho é um canal oficial (API ou feed de parceiros).
- **Uma loja suportada.** Só a Magazine Luiza tem adaptador; ele é testado contra uma loja simulada e um recorte de página real, e mudanças de layout da loja exigem atualização.
- **Windows primeiro.** Os scripts de inicialização são `.bat`; o modo hospedado roda em contêiner Linux.

## Próximos passos

- Fonte de dados por API/feed oficial, atrás da mesma interface dos adaptadores.
- Adaptadores para outras lojas que permitam coleta.
- Alertas de alta de preço e de volta ao estoque.
- Áreas de trabalho privadas por pessoa ou equipe (já desenhadas).

## Uso responsável

Projeto pessoal e demonstrativo, com ritmo baixo de requisições. Respeite os termos de uso e o `robots.txt` de cada loja, e não tente contornar captchas ou bloqueios.

<!-- last-filter:manual-review:start -->
## Limites e o que revisar manualmente

As verificações automáticas (`security_scan`, `supply_chain`, `audit`) são heurísticas: acham erros comuns, mas não provam que o app é seguro. Antes de expor este projeto, teste na mão:

- **Acesso a objetos.** Entre com duas contas diferentes e peça `PUT /api/alertas/regras/<int:produto_id>`, `PUT /api/usuarios/<int:usuario_id>/assinaturas`, `DELETE /api/minhas-sessoes/<int:sessao_id>` usando o id da *outra* conta. A resposta deve ser 403/404.
- **Requisições feitas pelo servidor.** Em todo campo que faz o servidor buscar uma URL, tente `http://127.0.0.1:PORTA/`, `http://localhost/` e `http://169.254.169.254/`. Devem ser recusadas.
- **Números e corridas.** Envie `0`, valores negativos e enormes em campos numéricos (quantidade, valor, desconto, limites), e dispare a mesma requisição duas vezes ao mesmo tempo em tudo o que gasta ou conta algo (saldo, estoque, cupons, cotas), por exemplo com `curl` em dois terminais.
- **Força bruta.** Tente 20 senhas ou códigos errados seguidos: você deve ser freado ou bloqueado.
- **Injeção.** Coloque `'`, `"` e `;` em todo campo de texto e parâmetro de URL; nada deve dar erro nem mudar o comportamento.
- **Site no ar.** Depois de publicar, rode `last-filter probe https://seu-site --i-own-this` e confirme que `/.env`, `/.git`, `/docs` e consoles de debug não respondem.
- **Dependências.** Rode `last-filter supply-chain . --osv` (envia nomes e versões dos pacotes ao OSV.dev) ou `pip-audit` / `npm audit` com frequência.

Resultado automático: 0 alto(s), 0 médio(s), 12 baixo(s) quando esta seção foi gerada.

Fora do alcance destas ferramentas: suas regras de negócio, configuração de serviços de terceiros (painel do banco, provedor de pagamento, permissões na nuvem) e tudo o que só aparece em execução com dados reais.
<!-- last-filter:manual-review:end -->

## Licença

MIT. Veja o arquivo [LICENSE](LICENSE).

## Autor

**Mateus Ticami** · [github.com/Ticami](https://github.com/Ticami)
