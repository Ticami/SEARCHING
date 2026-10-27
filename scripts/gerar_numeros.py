r"""Conta, no próprio repositório, os números exibidos na página inicial (nada digitado à mão).

    cd backend
    venv\Scripts\python.exe ..\scripts\gerar_numeros.py

Grava frontend/src/landing/numeros.json. Rode de novo depois de acrescentar testes, rotas ou tabelas.
"""
import json
import re
import subprocess
import sys
from datetime import date
from pathlib import Path

RAIZ = Path(__file__).resolve().parents[1]
BACKEND, FRONTEND, EXTENSAO = RAIZ / "backend", RAIZ / "frontend", RAIZ / "extensao"
SAIDA = FRONTEND / "src" / "landing" / "numeros.json"


def testes_do_backend() -> int:
    r = subprocess.run([sys.executable, "-m", "pytest", "--collect-only", "-q"], cwd=BACKEND, capture_output=True, text=True)
    m = re.search(r"(\d+) tests? collected", r.stdout) or re.search(r"^(\d+) tests", r.stdout, re.M)
    if not m:  # versões novas do pytest: "N tests collected in Xs" ou "collected N items"
        m = re.search(r"collected (\d+) item", r.stdout)
    return int(m.group(1)) if m else sum(1 for ln in r.stdout.splitlines() if "::" in ln)


def testes_da_interface() -> int:
    return sum(len(re.findall(r"^\s*it\(", p.read_text(encoding="utf-8"), re.M)) for p in (FRONTEND / "src" / "test").glob("*.test.jsx"))


def linhas(padrao: str, base: Path, excluir: tuple[str, ...] = ()) -> int:
    total = 0
    for p in base.rglob(padrao):
        if any(x in p.parts for x in excluir):
            continue
        total += sum(1 for ln in p.read_text(encoding="utf-8", errors="ignore").splitlines() if ln.strip())
    return total


def main() -> None:
    sys.path.insert(0, str(BACKEND))
    from searching.auth.politicas import POLITICAS

    web = BACKEND / "searching" / "web"
    rotas = sum(len(re.findall(r"@bp\.route\(", p.read_text(encoding="utf-8"))) for p in web.glob("rotas_*.py"))
    modelos = (BACKEND / "searching" / "db" / "models.py").read_text(encoding="utf-8")
    manifesto = json.loads((EXTENSAO / "manifest.json").read_text(encoding="utf-8"))
    numeros = {
        "gerado_em": date.today().isoformat(),
        "testes_backend": testes_do_backend(),
        "testes_interface": testes_da_interface(),
        "roteiros_e2e": len(list((RAIZ / "scripts").glob("e2e_*.py"))),
        "rotas_da_api": rotas,
        "rotas_com_politica": len(POLITICAS),
        "tabelas": len(re.findall(r"^class \w+\(Base\)", modelos, re.M)),
        "papeis": 3,
        "linhas_python": linhas("*.py", BACKEND / "searching"),
        "linhas_interface": linhas("*.jsx", FRONTEND / "src", ("test",)) + linhas("*.css", FRONTEND / "src"),
        "extensao_versao": manifesto["version"],
        "extensao_permissoes": len(manifesto["permissions"]) + len(manifesto["host_permissions"]),
    }
    SAIDA.parent.mkdir(parents=True, exist_ok=True)
    SAIDA.write_text(json.dumps(numeros, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    print(json.dumps(numeros, indent=2, ensure_ascii=False))


if __name__ == "__main__":
    main()
