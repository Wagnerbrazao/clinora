"""Roda as automações proativas de todas as clínicas. Agende no cron (ex.: a cada 15 min)."""
from django.core.management.base import BaseCommand

from apps.ai.automations import run_all


class Command(BaseCommand):
    help = "Roda as automações (lembretes, cobranças, retornos, resumo do dia)"

    def handle(self, *args, **opts):
        self.stdout.write(self.style.SUCCESS(f"{run_all()} novas propostas/ações"))
