"""Cria uma clínica de demonstração com dados realistas. Uso: python manage.py seed_demo [--reset]"""
import random
from datetime import date, datetime, time, timedelta

from django.core.management.base import BaseCommand
from django.db import transaction
from django.utils import timezone

from apps.accounts.models import Clinic, User
from apps.accounts.services import create_clinic
from apps.commercial.models import Campaign, Lead, PipelineStage, Quote, QuoteItem
from apps.engagement.models import SurveyResponse
from apps.inventory.models import InventoryItem
from apps.finance.models import Charge, Transaction
from apps.messaging.models import Conversation, KnowledgeEntry, Message
from apps.patients.models import Patient
from apps.scheduling.models import Appointment, Professional, Service, WaitlistEntry

EMAIL, PASSWORD, PIN = "admin@clinora.dev", "clinora123", "1234"

FIRST = ["Ana", "Bruno", "Carla", "Diego", "Eduarda", "Felipe", "Gabriela", "Henrique", "Isabela", "João", "Larissa", "Marcos",
         "Marina", "Natália", "Otávio", "Paula", "Rafael", "Sofia", "Thiago", "Vanessa", "Lucas", "Beatriz", "Gustavo", "Camila"]
LAST = ["Silva", "Souza", "Oliveira", "Lima", "Pereira", "Costa", "Almeida", "Ribeiro", "Martins", "Rocha", "Carvalho", "Gomes"]


class Command(BaseCommand):
    help = "Popula o banco com uma clínica de demonstração"

    def add_arguments(self, parser):
        parser.add_argument("--reset", action="store_true", help="Apaga a clínica demo antes de recriar")

    @transaction.atomic
    def handle(self, *args, reset=False, **opts):
        rnd = random.Random(42)
        existing = User.objects.filter(email=EMAIL).first()
        if existing and not reset:
            self.stdout.write("Demo já existe (use --reset para recriar).")
            return
        if existing:
            self._wipe(existing.clinic)

        clinic = create_clinic("Clínica Vida Plena", "11988887777")
        clinic.email, clinic.address = "contato@vidaplena.demo", "Av. Paulista, 1000 — São Paulo/SP"
        clinic.save()
        admin = User.objects.create_user(email=EMAIL, password=PASSWORD, name="Ana Admin", clinic=clinic, role=User.Role.ADMIN)
        admin.set_pin(PIN)
        admin.save()
        User.objects.create_user(email="recepcao@clinora.dev", password=PASSWORD, name="Rita Recepção", clinic=clinic, role=User.Role.RECEPTION)
        User.objects.create_user(email="financeiro@clinora.dev", password=PASSWORD, name="Fábio Financeiro", clinic=clinic, role=User.Role.FINANCE)
        doctor = User.objects.create_user(email="profissional@clinora.dev", password=PASSWORD, name="Helena Duarte", clinic=clinic, role=User.Role.PROFESSIONAL)
        doctor.set_pin(PIN)
        doctor.save()

        pros = [Professional.objects.create(clinic=clinic, name=n, specialty=s, council=c, color=col, payout_percent=p) for n, s, c, col, p in [
            ("Dra. Helena Duarte", "Dermatologia", "CRM-SP 123456", "#2563eb", 60),
            ("Dr. Paulo Mendes", "Clínica geral", "CRM-SP 654321", "#16a34a", 50),
            ("Dra. Júlia Nunes", "Nutrição", "CRN-3 98765", "#db2777", 50),
        ]]
        pros[0].user = doctor
        pros[0].save(update_fields=["user"])
        services = [Service.objects.create(clinic=clinic, name=n, duration_min=d, price_cents=p, return_in_days=r) for n, d, p, r in [
            ("Consulta dermatológica", 30, 35000, 30), ("Consulta clínica", 30, 25000, 60), ("Avaliação nutricional", 45, 28000, 30),
            ("Retorno", 15, 0, None), ("Limpeza de pele", 60, 22000, None), ("Botox", 45, 120000, 120),
        ]]

        patients = []
        for i in range(40):
            name = f"{FIRST[i % len(FIRST)]} {rnd.choice(LAST)}"
            patients.append(Patient.objects.create(
                clinic=clinic, name=name, phone=f"119{rnd.randint(10000000, 99999999)}", email=f"paciente{i}@exemplo.com",
                birth_date=date(rnd.randint(1960, 2005), rnd.randint(1, 12), rnd.randint(1, 28)),
                source=rnd.choice(["Instagram", "Indicação", "Google", "WhatsApp", "Convênio"]),
                tags=rnd.sample(["VIP", "Estética", "Plano mensal", "Primeira consulta"], rnd.randint(0, 2)),
            ))
        today = timezone.localdate()
        patients[0].birth_date = patients[0].birth_date.replace(month=today.month, day=min(today.day, 28))
        patients[0].save()
        for p in patients[1:4]:
            p.return_due_at = today + timedelta(days=rnd.randint(1, 6))
            p.save()

        tz = timezone.get_current_timezone()
        now_hour = timezone.localtime().hour
        S = Appointment.Status
        appts = []
        for day_offset in range(-30, 8):
            day = today + timedelta(days=day_offset)
            if day.weekday() == 6:
                continue
            for pro in pros:
                for hour in rnd.sample(range(8, 18), rnd.randint(3, 6)):
                    svc = rnd.choice(services[:3] if pro != pros[0] else [services[0], services[4], services[5]])
                    starts = datetime.combine(day, time(hour, 0), tzinfo=tz)
                    if day_offset < 0:
                        status = rnd.choices([S.COMPLETED, S.NO_SHOW, S.CANCELED], [85, 9, 6])[0]
                    elif day_offset == 0 and hour < now_hour - 1:
                        status = rnd.choices([S.COMPLETED, S.NO_SHOW], [90, 10])[0]
                    elif day_offset == 0 and hour == now_hour - 1:
                        status = rnd.choice([S.IN_PROGRESS, S.COMPLETED])
                    elif day_offset == 0 and hour == now_hour:
                        # quem está na clínica agora: sala de espera ou em atendimento
                        status = rnd.choice([S.CHECKED_IN, S.CHECKED_IN, S.IN_PROGRESS])
                    elif day_offset == 0:
                        status = rnd.choice([S.CONFIRMED, S.CONFIRMED, S.SCHEDULED])
                    else:
                        status = rnd.choice([S.SCHEDULED, S.SCHEDULED, S.CONFIRMED])
                    appts.append(Appointment(
                        clinic=clinic, patient=rnd.choice(patients), professional=pro, service=svc, starts_at=starts,
                        ends_at=starts + timedelta(minutes=svc.duration_min), status=status, price_cents=svc.price_cents,
                        booked_online=rnd.random() < 0.2,
                        finished_at=starts + timedelta(minutes=svc.duration_min) if status == S.COMPLETED else None,
                        checked_in_at=starts - timedelta(minutes=rnd.randint(3, 15)) if status in (S.CHECKED_IN, S.IN_PROGRESS) else None,
                        started_at=starts if status == S.IN_PROGRESS else None,
                        room="Consultório 1" if status == S.IN_PROGRESS else "",
                    ))
        Appointment.objects.bulk_create(appts)

        # A recepção nunca abre vazia: fora do expediente (noite, domingo) garante dois pacientes ainda por chegar hoje.
        pending_today = sum(1 for a in appts if a.starts_at.date() == today and a.status in (S.SCHEDULED, S.CONFIRMED))
        base = timezone.localtime().replace(minute=0, second=0, microsecond=0)
        for i in range(max(0, 2 - pending_today)):
            starts = min(base + timedelta(hours=1 + i), datetime.combine(today, time(23, 0), tzinfo=tz) - timedelta(minutes=30 * i))
            appts.append(Appointment.objects.create(
                clinic=clinic, patient=patients[30 + i], professional=pros[i], service=services[1], starts_at=starts,
                ends_at=starts + timedelta(minutes=30), status=S.CONFIRMED, price_cents=services[1].price_cents))

        T = Transaction
        for a in Appointment.objects.filter(clinic=clinic, status=S.COMPLETED, price_cents__gt=0).select_related("service"):
            paid = rnd.random() < 0.9
            T.objects.create(clinic=clinic, type=T.Type.INCOME, status=T.Status.PAID if paid else T.Status.PENDING, category="Consultas",
                             description=a.service.name, amount_cents=a.price_cents, method=rnd.choice(["PIX", "CREDIT", "DEBIT", "CASH"]),
                             due_date=a.starts_at.date(), paid_at=a.starts_at if paid else None, patient=a.patient, appointment=a,
                             professional=a.professional)
        month_start = today.replace(day=1)
        for cat, desc, amt, d in [("Aluguel", "Aluguel da sala", 800000, 5), ("Folha", "Salários equipe", 1200000, 5),
                                  ("Insumos", "Material descartável", 180000, 10), ("Marketing", "Anúncios Instagram", 150000, 12),
                                  ("Software", "Sistemas e internet", 45000, 15), ("Impostos", "Simples Nacional", 320000, 20)]:
            due = month_start + timedelta(days=d - 1)
            T.objects.create(clinic=clinic, type=T.Type.EXPENSE, status=T.Status.PAID if due <= today else T.Status.PENDING,
                             category=cat, description=desc, amount_cents=amt, due_date=due,
                             paid_at=timezone.now() if due <= today else None)
        for p in patients[5:8]:
            Charge.objects.create(clinic=clinic, patient=p, amount_cents=rnd.choice([25000, 35000, 120000]), method="PIX",
                                  status=Charge.Status.OVERDUE, description="Consulta", due_date=today - timedelta(days=rnd.randint(3, 15)),
                                  gateway="sandbox", pix_code="00020126-DEMO")

        # Pesquisas de satisfação das consultas concluídas (a maioria respondida, notas altas)
        comments = ["Atendimento excelente, muito atenciosa.", "Fui atendido no horário.", "Adorei o resultado!", "", "",
                    "Recepção muito simpática.", "Esperei um pouco, mas valeu a pena.", ""]
        done = list(Appointment.objects.filter(clinic=clinic, status=S.COMPLETED).order_by("-starts_at")[:60])
        for a in done:
            if rnd.random() < 0.35:
                continue
            answered = rnd.random() < 0.7
            score = rnd.choices([10, 9, 8, 7, 5, 3], [40, 28, 14, 8, 6, 4])[0] if answered else None
            SurveyResponse.objects.create(
                clinic=clinic, patient=a.patient, appointment=a, professional=a.professional, score=score,
                comment=(rnd.choice(comments) if answered and score >= 8 else "Demorou para ser chamado." if answered and score <= 5 else ""),
                answered_at=a.ends_at + timedelta(hours=rnd.randint(1, 20)) if answered else None)

        for name, sku, unit, qty, minimum, cost, days in [
            ("Toxina botulínica 100U", "TOX-100", "fr", 6, 4, 68000, 200), ("Ácido hialurônico 1 ml", "AH-1", "sg", 3, 5, 52000, 320),
            ("Luvas de procedimento M", "LUV-M", "cx", 18, 6, 3200, 500), ("Seringa 3 ml", "SER-3", "un", 240, 100, 45, 700),
            ("Anestésico tópico", "ANE-30", "tb", 4, 3, 2900, 25), ("Gaze estéril", "GAZ-10", "pct", 60, 20, 380, 400),
        ]:
            InventoryItem.objects.create(clinic=clinic, name=name, sku=sku, unit=unit, quantity=qty, min_quantity=minimum,
                                         cost_cents=cost, batch=f"L{rnd.randint(1000, 9999)}", expires_at=today + timedelta(days=days))

        for patient, status, items, discount in [
            (patients[20], Quote.Status.SENT, [(services[5], 1), (services[4], 3)], 10000),
            (patients[21], Quote.Status.APPROVED, [(services[4], 4)], 8000),
            (patients[22], Quote.Status.DRAFT, [(services[2], 1), (services[1], 2)], 0),
            (patients[23], Quote.Status.REJECTED, [(services[5], 2)], 0),
        ]:
            q = Quote.objects.create(clinic=clinic, patient=patient, status=status, discount_cents=discount, valid_until=today + timedelta(days=15))
            for svc, qty in items:
                QuoteItem.objects.create(quote=q, service=svc, description=svc.name, quantity=qty, unit_cents=svc.price_cents)

        Campaign.objects.create(clinic=clinic, name="Volta às consultas", status=Campaign.Status.SENT, sent_count=14,
                                sent_at=timezone.now() - timedelta(days=6), audience={"inactive_days": 180},
                                message="Oi, {nome}! Faz um tempo que você não vem. Que tal agendar seu retorno esta semana?")
        Campaign.objects.create(clinic=clinic, name="Pacientes VIP: semana da pele", audience={"tags": ["VIP"]},
                                message="Oi, {nome}! Esta semana a limpeza de pele sai com 15% para pacientes VIP. Quer um horário?")

        stages = list(PipelineStage.objects.filter(clinic=clinic).order_by("order"))
        for i, (name, interest, value) in enumerate([
            ("Fernanda Prado", "Botox", 120000), ("Ricardo Alves", "Consulta dermatológica", 35000),
            ("Patrícia Moura", "Emagrecimento", 280000), ("Leonardo Teixeira", "Check-up", 50000),
            ("Aline Barros", "Limpeza de pele", 22000), ("Caio Ramos", "Harmonização", 300000),
            ("Débora Freitas", "Avaliação nutricional", 28000), ("Igor Santana", "Botox", 120000),
        ]):
            Lead.objects.create(clinic=clinic, stage=stages[i % 5], name=name, phone=f"1197{rnd.randint(1000000, 9999999)}",
                                interest=interest, value_cents=value, source=rnd.choice(["Instagram", "Google", "Indicação"]),
                                next_follow_up_at=timezone.now() + timedelta(days=rnd.randint(-2, 5)))

        for title, content in [
            ("Endereço e estacionamento", "Av. Paulista, 1000, 5º andar. Estacionamento conveniado no subsolo com 1h grátis."),
            ("Horário de funcionamento", "Segunda a sábado, das 8h às 18h."),
            ("Convênios", "Atendemos particular. Emitimos recibo para reembolso de Bradesco Saúde, SulAmérica e Amil."),
            ("Formas de pagamento", "Pix, cartão de crédito em até 6x sem juros, débito e dinheiro."),
            ("Preparo para limpeza de pele", "Vir sem maquiagem e evitar ácidos 3 dias antes."),
        ]:
            KnowledgeEntry.objects.create(clinic=clinic, title=title, content=content)

        for p, msgs in [
            (patients[10], [("INBOUND", "Oi! Vocês têm horário com a dermatologista essa semana?")]),
            (patients[11], [("INBOUND", "Bom dia, preciso remarcar minha consulta de amanhã"), ("OUTBOUND", "Claro! Qual período fica melhor para você?"),
                            ("INBOUND", "De tarde, depois das 15h")]),
            (patients[12], [("INBOUND", "Qual o valor da limpeza de pele?")]),
        ]:
            conv = Conversation.objects.create(clinic=clinic, phone=p.phone, contact_name=p.name, patient=p,
                                               unread=sum(1 for d, _ in msgs if d == "INBOUND"))
            for direction, body in msgs:
                Message.objects.create(conversation=conv, direction=direction, author="CONTACT" if direction == "INBOUND" else "AI", body=body)

        WaitlistEntry.objects.create(clinic=clinic, patient=patients[15], professional=pros[0], preferred_period="tarde", notes="Quer antecipar")
        WaitlistEntry.objects.create(clinic=clinic, patient=patients[16], professional=pros[1], preferred_period="qualquer")

        from apps.ai.automations import run_clinic

        created = run_clinic(clinic)
        self.stdout.write(self.style.SUCCESS(
            f"Demo criada: {EMAIL} / {PASSWORD} (PIN {PIN}) · {len(patients)} pacientes · {len(appts)} consultas · {created} propostas da IA"))

    def _wipe(self, clinic: Clinic):
        from django.apps import apps as registry

        # apaga na ordem inversa de dependência: tudo que pertence à clínica
        for _ in range(3):
            for model in registry.get_models():
                if model is Clinic or model is User or not any(f.name == "clinic" for f in model._meta.fields):
                    continue
                try:
                    with transaction.atomic():
                        model.objects.filter(clinic=clinic).delete()
                except Exception:  # noqa: BLE001 - PROTECT; tenta de novo na próxima volta
                    pass
        User.objects.filter(clinic=clinic).exclude(email=EMAIL).delete()
        User.objects.filter(email=EMAIL).delete()
        clinic.delete()
