from django.contrib.auth.hashers import check_password, make_password
from django.contrib.auth.models import AbstractUser, BaseUserManager
from django.contrib.postgres.fields import ArrayField
from django.db import models

from apps.core.permissions import resolve_permissions


def default_ai_settings():
    # Autonomia da IA por tipo de ação: "auto" | "approval" | "off"
    return {
        "REPLY_WHATSAPP": "approval",
        "SEND_MESSAGE": "approval",
        "SCHEDULE_APPOINTMENT": "approval",
        "CONFIRM_APPOINTMENT": "approval",
        "CANCEL_APPOINTMENT": "approval",
        "RESCHEDULE_APPOINTMENT": "approval",
        "CREATE_CHARGE": "approval",
        "FILL_WAITLIST_SLOT": "approval",
        "DAILY_SUMMARY": "approval",
    }


def default_working_days():
    return [0, 1, 2, 3, 4, 5]


class Clinic(models.Model):
    name = models.CharField(max_length=120)
    slug = models.SlugField(unique=True, help_text="Página pública de agendamento: /agendar/<slug>")
    document = models.CharField("CNPJ", max_length=20, blank=True)
    phone = models.CharField(max_length=20, blank=True)
    email = models.EmailField(blank=True)
    address = models.CharField(max_length=255, blank=True)
    opening_hour = models.PositiveSmallIntegerField(default=8)
    closing_hour = models.PositiveSmallIntegerField(default=18)
    # Dias de atendimento (0=segunda … 6=domingo). Padrão: segunda a sábado.
    working_days = ArrayField(models.PositiveSmallIntegerField(), default=default_working_days, blank=True)
    ai_settings = models.JSONField(default=default_ai_settings)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return self.name


class UserManager(BaseUserManager):
    use_in_migrations = True

    def create_user(self, email, password=None, **extra):
        user = self.model(email=self.normalize_email(email).lower(), **extra)
        user.set_password(password)
        user.save(using=self._db)
        return user

    def create_superuser(self, email, password=None, **extra):
        extra.update(is_staff=True, is_superuser=True, role=User.Role.ADMIN)
        return self.create_user(email, password, **extra)


class User(AbstractUser):
    class Role(models.TextChoices):
        ADMIN = "ADMIN", "Administrador"
        RECEPTION = "RECEPTION", "Recepção"
        PROFESSIONAL = "PROFESSIONAL", "Profissional de saúde"
        FINANCE = "FINANCE", "Financeiro"

    username = None
    first_name = None
    last_name = None
    name = models.CharField(max_length=120)
    email = models.EmailField(unique=True)
    clinic = models.ForeignKey(Clinic, null=True, blank=True, on_delete=models.CASCADE, related_name="users")
    role = models.CharField(max_length=20, choices=Role.choices, default=Role.RECEPTION)
    # Ajustes de permissão além do cargo: {"grant": [...], "deny": [...]}
    permission_overrides = models.JSONField(default=dict, blank=True)
    # PIN para ações sensíveis (caixa, exclusão de prontuário)
    pin_hash = models.CharField(max_length=128, blank=True)

    USERNAME_FIELD = "email"
    REQUIRED_FIELDS = ["name"]
    objects = UserManager()

    @property
    def permissions(self) -> list[str]:
        return resolve_permissions(self.role, self.permission_overrides)

    def set_pin(self, pin: str):
        self.pin_hash = make_password(pin)

    def check_pin(self, pin: str | None) -> bool:
        return bool(self.pin_hash and pin and check_password(pin, self.pin_hash))

    def __str__(self):
        return self.name
