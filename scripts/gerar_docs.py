"""Gera as imagens e o GIF do README a partir dos dados de demonstração (nada de dados reais).

    cd backend
    venv\\Scripts\\python.exe ..\\scripts\\gerar_docs.py

Sobe o servidor e o frontend com o banco de demonstração, fotografa as telas com o Chrome em modo headless
e grava em docs/. Requer Chrome instalado e `npm install` já feito em frontend/.
"""
import os
import shutil
import subprocess
import sys
import time
import urllib.request
from pathlib import Path

from PIL import Image
from selenium import webdriver
from selenium.webdriver.chrome.options import Options
from selenium.webdriver.chrome.service import Service
from webdriver_manager.chrome import ChromeDriverManager

RAIZ = Path(__file__).resolve().parents[1]
BACKEND, FRONTEND, DOCS = RAIZ / "backend", RAIZ / "frontend", RAIZ / "docs"
sys.path.insert(0, str(BACKEND))

from searching.demo import gerar_demo  # noqa: E402

DB = BACKEND / "data" / "demo.db"
PRINTS = BACKEND / "data" / "demo" / "prints"

# (arquivo, rota, altura da janela, ação opcional em JS antes da foto, tema)
TELAS = [
    ("landing", "/", 1000, None, "escuro"),
    ("inicio", "/app", 1500, None, "escuro"),
    ("relatorios", "/app/reports", 900, None, "escuro"),
    ("curvas", "/app/curves", 900, None, "escuro"),
    ("prints", "/app/prints", 1100, "const b=[...document.querySelectorAll('.folders button')][0]; b && b.click();", "escuro"),
    ("revisao", "/app/review", 1000, None, "escuro"),
    ("alertas", "/app/alerts", 1500, None, "escuro"),
    ("inicio-claro", "/app", 1500, None, "claro"),
]
# imagens que o README mantém em docs/ e as que a página inicial (landing) usa, em frontend/public/capturas/
SALVAR_PNG = {"landing", "inicio", "curvas", "revisao", "inicio-claro"}
PARA_LANDING = {"relatorios", "curvas", "prints"}
SEQUENCIA_GIF = ["inicio", "relatorios", "curvas", "prints", "revisao", "alertas"]
CAPTURAS = FRONTEND / "public" / "capturas"
PORTA_API, PORTA_APP = 5100, 5273  # portas próprias: não esbarram no programa que você já tenha aberto (5000 e 5173)


def _porta_ocupada(porta: int) -> bool:
    import socket

    with socket.socket() as s:
        s.settimeout(0.5)
        return s.connect_ex(("127.0.0.1", porta)) == 0


def esperar(url: str, tentativas: int = 60) -> None:
    for _ in range(tentativas):
        try:
            urllib.request.urlopen(url, timeout=2)
            return
        except Exception:
            time.sleep(1)
    raise RuntimeError(f"{url} não respondeu")


def encerrar(proc: subprocess.Popen) -> None:
    if proc.poll() is None:
        subprocess.run(["taskkill", "/PID", str(proc.pid), "/T", "/F"], capture_output=True)


def main() -> None:
    DOCS.mkdir(exist_ok=True)
    gerar_demo(DB, PRINTS)

    ocupadas = [p for p in (PORTA_API, PORTA_APP) if _porta_ocupada(p)]
    if ocupadas:
        sys.exit(f"Portas {ocupadas} ocupadas: feche o que as usa e rode de novo (nada foi alterado).")

    env = {
        **os.environ,
        "SEARCHING_PORT": str(PORTA_API),
        "SEARCHING_API": f"http://127.0.0.1:{PORTA_API}",
        "SEARCHING_ORIGENS": f"http://localhost:{PORTA_APP},http://127.0.0.1:{PORTA_APP}",
        "SEARCHING_DB": str(DB),
        "SEARCHING_PRINTS": str(PRINTS),
        # endereços de exemplo: a tela Alertas não pode mostrar o e-mail real de ninguém
        "SMTP_HOST": "smtp.example.com", "SMTP_USER": "alertas@example.com", "SMTP_PASSWORD": "demo",
        "ALERTA_DESTINATARIOS": "voce@example.com",
    }
    servidor = subprocess.Popen([sys.executable, "server.py"], cwd=BACKEND, env=env, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    vite = subprocess.Popen(["npm.cmd", "run", "dev", "--", "--host", "127.0.0.1", "--port", str(PORTA_APP), "--strictPort"], cwd=FRONTEND, env=env, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    driver = None
    try:
        esperar(f"http://127.0.0.1:{PORTA_API}/api/health")
        esperar(f"http://127.0.0.1:{PORTA_APP}/")

        opcoes = Options()
        opcoes.add_argument("--headless=new")
        opcoes.add_argument("--hide-scrollbars")
        driver = webdriver.Chrome(service=Service(ChromeDriverManager().install()), options=opcoes)

        CAPTURAS.mkdir(parents=True, exist_ok=True)
        quadros = {}
        for nome, rota, altura, js, tema in TELAS:
            driver.set_window_size(1280, altura)
            driver.get(f"http://localhost:{PORTA_APP}/")  # a escolha de tema fica no localStorage desta origem
            driver.execute_script(f"localStorage.setItem('searching_tema', '{tema}')")
            driver.get(f"http://localhost:{PORTA_APP}{rota}")
            time.sleep(3)
            if js:
                driver.execute_script(js)
                time.sleep(2)
            destino = DOCS / f"{nome}.png"
            driver.save_screenshot(str(destino))
            quadros[nome] = Image.open(destino).convert("RGB")
            if nome in PARA_LANDING:
                shutil.copy(destino, CAPTURAS / f"{nome}.png")
            print(f"capturada: {nome} ({quadros[nome].size[0]}x{quadros[nome].size[1]}, tema {tema})")
        driver.execute_script("localStorage.removeItem('searching_tema')")

        # GIF: largura 880, janela recortada em 880x560 do topo de cada tela, paleta reduzida para ficar leve
        reduzidos = []
        for nome in SEQUENCIA_GIF:
            q = quadros[nome]
            q = q.resize((880, round(q.size[1] * 880 / q.size[0])), Image.LANCZOS).crop((0, 0, 880, 560))
            reduzidos.append(q.quantize(colors=96, method=Image.Quantize.MEDIANCUT))
        reduzidos[0].save(DOCS / "demo.gif", save_all=True, append_images=reduzidos[1:], duration=2200, loop=0, optimize=True)
        shutil.copy(DOCS / "demo.gif", CAPTURAS / "demonstracao.gif")
        quadros[SEQUENCIA_GIF[0]].crop((0, 0, 1264, 790)).save(CAPTURAS / "demonstracao-parada.png", optimize=True)  # quadro parado da landing

        for nome, *_ in TELAS:
            if nome not in SALVAR_PNG:
                (DOCS / f"{nome}.png").unlink(missing_ok=True)
        print("docs/ atualizada:", ", ".join(sorted(p.name for p in DOCS.iterdir())))
    finally:
        if driver:
            driver.quit()
        encerrar(servidor)
        encerrar(vite)


if __name__ == "__main__":
    main()
