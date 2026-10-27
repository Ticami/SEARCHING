"""Confere o contraste (WCAG 2.1 AA) dos pares de cor usados em texto nos dois temas de frontend/src/styles/tokens.css.

    python scripts/verificar_contraste.py        # sai com código 1 se algum par ficar abaixo do mínimo

Texto normal: mínimo 4,5:1. Texto grande (>= 24 px, ou 18,66 px em negrito), componentes e foco: mínimo 3:1.
"""
import re
import sys
from pathlib import Path

TOKENS = Path(__file__).resolve().parents[1] / "frontend" / "src" / "styles" / "tokens.css"

# (texto, fundo, mínimo, descrição)
PARES = [
    ("texto", "fundo", 4.5, "texto sobre a página"),
    ("texto", "painel", 4.5, "texto sobre painel"),
    ("texto-2", "fundo", 4.5, "texto secundário"),
    ("texto-2", "painel", 4.5, "texto secundário sobre painel"),
    ("mudo", "fundo", 4.5, "texto de apoio"),
    ("mudo", "painel", 4.5, "texto de apoio sobre painel"),
    ("mudo", "painel-2", 4.5, "texto de apoio sobre faixa/cabeçalho de tabela"),
    ("ouro", "fundo", 4.5, "dourado em texto/links"),
    ("ouro", "painel", 4.5, "dourado em texto sobre painel"),
    ("ouro-forte", "fundo", 4.5, "dourado forte (hover) em texto"),
    ("sobre-ouro", "ouro", 4.5, "rótulo do botão principal"),
    ("sobre-ouro", "ouro-forte", 4.5, "botão principal em hover"),
    ("perigo", "fundo", 4.5, "mensagem de erro"),
    ("perigo", "painel", 4.5, "mensagem de erro sobre painel"),
    ("ok", "fundo", 4.5, "mensagem de sucesso"),
    ("ok", "painel", 4.5, "mensagem de sucesso sobre painel"),
    ("foco", "fundo", 3.0, "anel de foco sobre a página"),
    ("foco", "painel", 3.0, "anel de foco sobre painel"),
    ("borda-campo", "fundo", 3.0, "borda de campos e botões (componente)"),
    ("borda-campo", "painel", 3.0, "borda de campos sobre painel"),
]


def luminancia(hex_):
    r, g, b = (int(hex_[i : i + 2], 16) / 255 for i in (1, 3, 5))
    f = lambda c: c / 12.92 if c <= 0.03928 else ((c + 0.055) / 1.055) ** 2.4  # noqa: E731
    return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b)


def razao(a, b):
    la, lb = sorted((luminancia(a), luminancia(b)), reverse=True)
    return (la + 0.05) / (lb + 0.05)


def ler_temas():
    css = TOKENS.read_text(encoding="utf-8")
    temas = {}
    for nome, seletor in (("escuro", r':root,\s*:root\[data-tema="escuro"\]'), ("claro", r':root\[data-tema="claro"\]')):
        bloco = re.search(seletor + r"\s*\{(.*?)\}", css, re.S).group(1)
        temas[nome] = dict(re.findall(r"--([\w-]+):\s*(#[0-9a-fA-F]{6})", bloco))
    return temas


def main() -> int:
    falhas = 0
    for tema, cores in ler_temas().items():
        print(f"\nTema {tema}")
        for t, f, minimo, desc in PARES:
            r = razao(cores[t], cores[f])
            ok = r >= minimo
            falhas += not ok
            print(f"  {'ok ' if ok else 'FALHA'} {r:5.2f}:1 (mín. {minimo}) {t} sobre {f}: {desc}")
    print("\nTodos os pares passam." if not falhas else f"\n{falhas} par(es) abaixo do mínimo.")
    return 1 if falhas else 0


if __name__ == "__main__":
    sys.exit(main())
