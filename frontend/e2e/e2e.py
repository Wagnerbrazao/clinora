"""
Teste ponta a ponta da Clinora pela interface (Playwright).
Uso: python e2e/e2e.py [http://localhost:5180]   — precisa do backend em :8000 com `seed_demo --reset`.
Cada passo é independente: uma falha é registrada com screenshot em e2e/falhas/ e o teste segue.
"""
import os
import re
import sys
import time
import traceback
from datetime import date, timedelta

from playwright.sync_api import expect, sync_playwright

BASE = sys.argv[1] if len(sys.argv) > 1 else "http://localhost:5180"
OUT = os.path.join(os.path.dirname(__file__), "falhas")
os.makedirs(OUT, exist_ok=True)
STAMP = str(int(time.time()))[-5:]
PATIENT = f"Teste E2E {STAMP}"
results: list[tuple[str, bool, str]] = []
console_errors: list[str] = []


def step(page, name):
    def deco(fn):
        t = time.time()
        try:
            fn()
            results.append((name, True, f"{time.time() - t:.1f}s"))
            print(f"  ok   {name}")
        except Exception as e:  # noqa: BLE001
            slug = re.sub(r"\W+", "_", name.lower())[:40]
            page.screenshot(path=os.path.join(OUT, f"{slug}.png"), full_page=True)
            msg = str(e).splitlines()[0][:220]
            results.append((name, False, msg))
            print(f"  FAIL {name}: {msg}")
            if os.environ.get("E2E_TRACE"):
                traceback.print_exc()
        return fn
    return deco


def toast(page, text):
    expect(page.get_by_text(text, exact=False).first).to_be_visible(timeout=8000)


def pick_patient(scope, name):
    scope.get_by_placeholder("Buscar por nome, telefone ou CPF").fill(name)
    scope.locator("button", has_text=name).filter(has_not_text="Cadastrar").first.click()


def pick_public_slot(pg):
    """Escolhe o primeiro horário livre, avançando de dia se hoje já acabou."""
    slot = pg.locator("button", has_text=re.compile(r"^\d{2}:\d{2}$"))
    for i in range(1, 6):
        try:
            expect(slot.first).to_be_visible(timeout=2500)
            break
        except AssertionError:
            pg.locator("button", has_text=re.compile(r"^\s*\S{3}\s*\d{1,2}")).nth(i).click()
    slot.first.click()


def next_weekday(d=None):
    d = (d or date.today()) + timedelta(days=1)
    while d.weekday() == 6:
        d += timedelta(days=1)
    return d


with sync_playwright() as p:
    browser = p.chromium.launch()
    ctx = browser.new_context(viewport={"width": 1440, "height": 900}, locale="pt-BR", timezone_id="America/Sao_Paulo")
    page = ctx.new_page()
    page.set_default_timeout(8000)
    page.on("pageerror", lambda e: console_errors.append(f"pageerror: {e}"))
    page.on("console", lambda m: m.type == "error" and "favicon" not in m.text and console_errors.append(m.text[:200]))
    page.on("response", lambda r: (r.status >= 500 or r.status == 401) and console_errors.append(f"HTTP {r.status} {r.request.method} {r.url}"))
    page.on("response", lambda r: "/api/" in r.url and r.status >= 400 and console_errors.append(f"HTTP {r.status} {r.request.method} {r.url}"))
    page.on("framenavigated", lambda f: f == page.main_frame and "/login" in f.url and console_errors.append(f"-> foi para login vindo de etapa {len(results)}"))
    print(f"E2E em {BASE}")

    @step(page, "site comercial e redirecionamento sem login")
    def _():
        page.goto(BASE + "/")
        page.wait_for_url("**/site")
        expect(page.get_by_role("heading", level=1)).to_contain_text("nunca mais esquece")

    @step(page, "login com senha errada mostra erro")
    def _():
        page.goto(BASE + "/login")
        page.get_by_label("E-mail").fill("admin@clinora.dev")
        page.get_by_label("Senha").fill("errada")
        page.get_by_role("button", name="Entrar").click()
        expect(page.locator("body")).to_contain_text(re.compile(r"(inválid|incorret|credenciais|No active account)", re.I), timeout=8000)

    @step(page, "login")
    def _():
        page.get_by_label("Senha").fill("clinora123")
        page.get_by_role("button", name="Entrar").click()
        page.wait_for_url(BASE + "/")
        expect(page.get_by_role("heading", level=1)).to_contain_text("Ana")

    @step(page, "cadastrar paciente")
    def _():
        page.goto(BASE + "/pacientes")
        page.get_by_role("button", name="Novo paciente").click()
        page.get_by_label("Nome completo").fill(PATIENT)
        page.get_by_label("WhatsApp").fill(f"1198{STAMP}123")
        page.get_by_role("dialog").get_by_role("button", name=re.compile("Salvar|Cadastrar")).click()
        toast(page, "Paciente cadastrado")

    day = next_weekday()

    @step(page, "agendar consulta pela agenda")
    def _():
        page.goto(BASE + f"/agenda?date={day.isoformat()}")
        page.get_by_role("button", name="Nova consulta").click()
        dlg = page.get_by_role("dialog")
        pick_patient(dlg, PATIENT)
        dlg.get_by_label("Profissional").select_option(index=1)
        dlg.get_by_label("Serviço").select_option(index=1)
        dlg.get_by_label("Data").fill(day.isoformat())
        dlg.locator("button", has_text=re.compile(r"^\d{2}:\d{2}$")).first.click()
        dlg.get_by_role("button", name="Agendar").click()
        toast(page, "agendad")

    @step(page, "agenda: clicar num horário vazio já traz profissional e horário")
    def _():
        far = next_weekday(day + timedelta(days=21))  # dia sem consultas da demonstração
        page.goto(BASE + f"/agenda?date={far.isoformat()}")
        col = page.locator("[data-agenda-col]").first
        col.wait_for()
        col.click(position={"x": 60, "y": 72 * 2 + 40})  # 2h30 depois da abertura
        dlg = page.get_by_role("dialog")
        expect(dlg.get_by_label("Profissional")).not_to_have_value("")
        expect(dlg.locator("button.bg-brand-500", has_text=re.compile(r"^\d{2}:30$"))).to_be_visible()
        page.keyboard.press("Escape")

    @step(page, "agenda: semana sem consultas sobrepostas")
    def _():
        page.goto(BASE + "/agenda")
        page.get_by_role("button", name="Semana").click()
        page.wait_for_timeout(1200)
        overlaps = page.evaluate("""() => {
          let n = 0
          for (const col of document.querySelectorAll('[data-agenda-col]')) {
            const r = [...col.querySelectorAll('button[title]')].map((b) => b.getBoundingClientRect())
            for (let i = 0; i < r.length; i++) for (let j = i + 1; j < r.length; j++)
              if (r[i].left < r[j].right - 1 && r[j].left < r[i].right - 1 && r[i].top < r[j].bottom - 1 && r[j].top < r[i].bottom - 1) n++
          }
          return n
        }""")
        assert overlaps == 0, f"{overlaps} consultas sobrepostas na semana"

    @step(page, "abrir consulta e fazer o fluxo de status até concluir")
    def _():
        page.goto(BASE + f"/agenda?date={day.isoformat()}")
        page.get_by_text(PATIENT).first.click()
        for label in ["Confirmar", "Check-in", "Iniciar atendimento", "Concluir"]:
            page.get_by_role("button", name=label, exact=True).click()
            page.wait_for_timeout(700)
        expect(page.get_by_text("Concluída").first).to_be_visible()

    @step(page, "abrir caixa")
    def _():
        page.goto(BASE + "/financeiro/caixa")
        page.wait_for_load_state("networkidle")
        if not page.get_by_role("button", name="Abrir caixa").count():
            return  # já estava aberto
        page.get_by_role("button", name="Abrir caixa").click()
        page.get_by_placeholder("••••").fill("1234")
        page.get_by_role("dialog").last.get_by_role("button", name=re.compile("Confirmar|Abrir")).click()
        toast(page, "Caixa aberto")

    @step(page, "receber a consulta no caixa (e bloquear segundo recebimento)")
    def _():
        page.goto(BASE + f"/agenda?date={day.isoformat()}")
        page.get_by_text(PATIENT).first.click()
        page.get_by_role("button", name="Receber no caixa").click()
        page.get_by_role("dialog").last.get_by_role("button", name=re.compile("Receber|Confirmar")).click()
        toast(page, "ecebid")
        page.get_by_role("button", name="Receber no caixa").click()
        page.get_by_role("dialog").last.get_by_role("button", name=re.compile("Receber|Confirmar")).click()
        toast(page, "já foi recebida")

    @step(page, "prontuário: escrever SOAP e assinar com PIN")
    def _():
        page.goto(BASE + "/pacientes")
        page.get_by_placeholder("Buscar por nome, telefone, CPF ou e-mail").fill(PATIENT)
        page.get_by_text(PATIENT).first.click()
        page.wait_for_url(re.compile(r"/pacientes/\d+"))
        pid = page.url.rstrip("/").split("/")[-1]
        page.goto(BASE + f"/atendimento?patient={pid}")
        page.get_by_label(re.compile("^Profissional")).first.select_option(index=1)
        page.get_by_label(re.compile("Subjetivo|Queixa", re.I)).first.fill("Paciente relata dor de cabeça há 3 dias.")
        page.get_by_role("button", name=re.compile("Salvar")).first.click()
        toast(page, "alv")
        page.get_by_role("button", name=re.compile("Assinar")).first.click()
        page.get_by_placeholder("••••").fill("1234")
        page.get_by_role("dialog").last.get_by_role("button", name=re.compile("Assinar|Confirmar")).click()
        toast(page, "ssinad")

    @step(page, "aprovar uma sugestão da IA")
    def _():
        page.goto(BASE + "/ia")
        expect(page.get_by_role("button", name="Aprovar", exact=True).first).to_be_visible()
        before = page.get_by_role("button", name="Aprovar", exact=True).count()
        assert before > 0, "nenhuma sugestão pendente"
        page.get_by_role("button", name="Aprovar", exact=True).first.click()
        toast(page, "aprovada")
        page.wait_for_timeout(800)
        assert page.get_by_role("button", name="Aprovar", exact=True).count() == before - 1

    @step(page, "recusar uma sugestão da IA")
    def _():
        page.get_by_role("button", name="Recusar").first.click()
        toast(page, "recusada")

    @step(page, "WhatsApp: simular mensagem e receber sugestão de resposta")
    def _():
        page.goto(BASE + "/whatsapp")
        page.get_by_text("Simular mensagem de paciente").click()
        page.get_by_label("Telefone").fill(f"1197{STAMP}000")
        page.get_by_label("Nome", exact=True).fill("Joana Simulada")
        page.get_by_label("Mensagem").fill("Oi, quero marcar uma consulta de dermatologia")
        page.get_by_role("button", name="Simular", exact=True).click()
        expect(page.get_by_text("Joana Simulada").first).to_be_visible(timeout=10000)
        page.goto(BASE + "/ia")
        expect(page.get_by_text(re.compile("Joana", re.I)).first).to_be_visible(timeout=10000)

    @step(page, "comercial: criar lead")
    def _():
        page.goto(BASE + "/comercial")
        page.get_by_role("button", name="Novo lead").click()
        dlg = page.get_by_role("dialog")
        dlg.get_by_label(re.compile("^Nome")).fill(f"Lead {STAMP}")
        dlg.get_by_label(re.compile("WhatsApp|Telefone")).first.fill("11955550000")
        dlg.get_by_role("button", name=re.compile("Salvar|Criar")).click()
        expect(page.get_by_text(f"Lead {STAMP}")).to_be_visible()

    @step(page, "financeiro: gerar cobrança Pix e simular pagamento")
    def _():
        page.goto(BASE + "/financeiro/cobrancas")
        page.get_by_role("button", name="Nova cobrança").click()
        dlg = page.get_by_role("dialog")
        pick_patient(dlg, PATIENT)
        dlg.get_by_label(re.compile("^Valor")).fill("150")
        dlg.get_by_label(re.compile("Descrição")).fill("Teste E2E")
        dlg.get_by_role("button", name=re.compile("Gerar|Criar|Enviar")).click()
        toast(page, "obrança")
        page.get_by_role("button", name="Simular pagamento").click()  # o detalhe abre sozinho após gerar
        toast(page, "ag")

    @step(page, "resumo financeiro + explicar com IA")
    def _():
        page.goto(BASE + "/financeiro")
        page.get_by_role("button", name="Explicar com IA").click()
        expect(page.get_by_text("Análise da IA")).to_be_visible(timeout=20000)
        assert "{" not in page.get_by_text("Análise da IA").locator("xpath=../..").inner_text(), "texto cru com dicionário"

    @step(page, "assistente (Ctrl+K) responde")
    def _():
        page.goto(BASE + "/")
        page.get_by_role("button", name=re.compile("Pedir à IA")).click()
        box = page.get_by_placeholder("O que você quer que a IA faça?")
        box.fill("Quantas consultas tenho amanhã?")
        box.press("Enter")
        expect(page.locator("body")).to_contain_text(re.compile("ANTHROPIC_API_KEY|consult", re.I), timeout=30000)
        page.keyboard.press("Escape")

    @step(page, "automações: rodar agora")
    def _():
        page.goto(BASE + "/ia/automacoes")
        page.get_by_role("button", name=re.compile("Rodar")).first.click()
        expect(page.locator("body")).to_contain_text(re.compile("propost|sugest|nenhum|nada", re.I), timeout=10000)


    @step(page, "recepção: check-in e chamar paciente")
    def _():
        page.goto(BASE + "/recepcao")
        btn = page.get_by_role("button", name="Check-in", exact=True)
        expect(btn.first).to_be_visible()
        n = btn.count()
        btn.first.click()
        expect(btn).to_have_count(n - 1)
        page.get_by_role("button", name="Chamar", exact=True).first.click()
        page.get_by_role("button", name="Chamar no painel").click()
        expect(page.get_by_role("button", name="Chamar no painel")).to_have_count(0)
        page.goto(BASE + "/painel")
        expect(page.locator("body")).to_contain_text(re.compile("Consultório|Sala", re.I))

    @step(page, "lista de espera: adicionar paciente")
    def _():
        page.goto(BASE + "/lista-de-espera")
        page.get_by_role("button", name=re.compile("Adicionar")).first.click()
        dlg = page.get_by_role("dialog")
        pick_patient(dlg, PATIENT)
        dlg.get_by_role("button", name=re.compile("Adicionar")).click()
        toast(page, "adicionado à lista de espera")

    @step(page, "orçamento: criar e aprovar (vira pacote)")
    def _():
        page.goto(BASE + "/orcamentos")
        page.get_by_role("button", name=re.compile("Novo orçamento")).click()
        dlg = page.get_by_role("dialog")
        pick_patient(dlg, PATIENT)
        dlg.locator("select").first.select_option(index=1)
        dlg.locator("input[type=number]").first.fill("4")
        dlg.get_by_role("button", name="Criar orçamento").click()
        toast(page, "Orçamento criado")
        page.get_by_role("button", name=re.compile("^Aprovar")).first.click()
        toast(page, "provado")

    @step(page, "equipe: cadastrar recepcionista")
    def _():
        page.goto(BASE + "/configuracoes/equipe")
        page.get_by_role("button", name="Novo membro").click()
        dlg = page.get_by_role("dialog")
        dlg.get_by_label("Nome").fill("Rec E2E")
        dlg.get_by_label("E-mail").fill(f"rec{STAMP}@teste.dev")
        dlg.get_by_label("Senha inicial").fill("senha12345")
        dlg.get_by_role("button", name="Salvar").click()
        expect(page.get_by_text("Rec E2E")).to_be_visible()

    @step(page, "recepcionista não vê o financeiro completo nem a equipe")
    def _():
        c = browser.new_context(viewport={"width": 1280, "height": 800})
        pg = c.new_page()
        pg.goto(BASE + "/login")
        pg.get_by_label("E-mail").fill(f"rec{STAMP}@teste.dev")
        pg.get_by_label("Senha").fill("senha12345")
        pg.get_by_role("button", name="Entrar").click()
        pg.wait_for_url(BASE + "/")
        pg.goto(BASE + "/configuracoes/equipe")
        expect(pg.get_by_text("Sem permissão")).to_be_visible()
        c.close()


    @step(page, "configurações: dias de atendimento refletem na agenda online")
    def _():
        page.goto(BASE + "/configuracoes")
        group = page.get_by_role("group", name="Dias de atendimento")
        expect(group.get_by_role("button", name="Dom")).to_have_attribute("aria-pressed", "false")
        c = browser.new_context()
        pg = c.new_page()
        pg.goto(BASE + "/agendar/clinica-vida-plena")
        pg.get_by_text("Consulta clínica").click()
        if pg.get_by_text("Dr. Paulo Mendes").count():
            pg.get_by_text("Dr. Paulo Mendes").first.click()
        pick_public_slot(pg)
        assert pg.get_by_role("button", name=re.compile("^dom", re.I)).count() == 0, "domingo apareceu na agenda online"
        c.close()

    ctx2 = browser.new_context(viewport={"width": 390, "height": 844}, locale="pt-BR", timezone_id="America/Sao_Paulo")
    pub = ctx2.new_page()
    pub.set_default_timeout(8000)
    pub.on("response", lambda r: r.status >= 500 and console_errors.append(f"HTTP {r.status} {r.request.method} {r.url}"))

    @step(pub, "agendamento online público (celular)")
    def _():
        pub.goto(BASE + "/agendar/clinica-vida-plena")
        pub.get_by_text("Consulta clínica").click()
        pub.wait_for_timeout(500)
        prof = pub.get_by_text("Dr. Paulo Mendes")
        if prof.count():
            prof.first.click()
        pick_public_slot(pub)
        pub.get_by_role("button", name="Continuar").click()
        pub.get_by_label(re.compile("Nome")).fill(f"Online {STAMP}")
        pub.get_by_label(re.compile("WhatsApp")).fill(f"1196{STAMP}111")
        pub.get_by_role("button", name=re.compile("Confirmar|Agendar")).click()
        expect(pub.locator("body")).to_contain_text(re.compile("confirmad|agendad", re.I), timeout=10000)

    @step(pub, "celular: login e navegar pelos módulos")
    def _():
        pub.goto(BASE + "/login")
        pub.get_by_label("E-mail").fill("admin@clinora.dev")
        pub.get_by_label("Senha").fill("clinora123")
        pub.get_by_role("button", name="Entrar").click()
        pub.wait_for_url(BASE + "/")
        pub.get_by_role("link", name="Financeiro").last.click()
        pub.get_by_role("link", name="Cobranças").click()
        expect(pub.get_by_role("heading", level=1)).to_have_text("Cobranças")
        pub.get_by_role("link", name="IA").last.click()
        expect(pub.get_by_role("heading", level=1)).to_have_text("Aprovações")

    @step(pub, "cadastro de nova clínica")
    def _():
        c = browser.new_context()
        pg = c.new_page()
        pg.goto(BASE + "/cadastro")
        pg.get_by_label("Nome da clínica").fill(f"Clínica E2E {STAMP}")
        pg.get_by_label("Seu nome").fill("Dona E2E")
        pg.get_by_label("WhatsApp").fill("11977776666")
        pg.get_by_label("E-mail").fill(f"dona{STAMP}@teste.dev")
        pg.get_by_label("Senha").fill("senha12345")
        pg.get_by_role("button", name=re.compile("Criar|Cadastrar|Começar")).click()
        pg.wait_for_url(BASE + "/", timeout=15000)
        expect(pg.get_by_role("heading", level=1)).to_contain_text("Dona")
        c.close()

    browser.close()

ok = sum(1 for _, s, _ in results if s)
print(f"\n{ok}/{len(results)} passos ok")
for name, s, info in results:
    if not s:
        print(f"  x {name}: {info}")
if console_errors:
    print("\nErros de console/HTTP 5xx:")
    for e in dict.fromkeys(console_errors):
        print("  -", e[:220])
sys.exit(0 if ok == len(results) else 1)
