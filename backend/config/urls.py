from django.contrib import admin
from django.urls import include, path
from rest_framework.routers import DefaultRouter
from rest_framework_simplejwt.views import TokenRefreshView

from apps.accounts import views as accounts
from apps.ai import views as ai
from apps.clinical import views as clinical
from apps.commercial import views as commercial
from apps.dashboard.views import DashboardView
from apps.engagement import views as engagement
from apps.finance import views as finance
from apps.inventory.views import InventoryItemViewSet
from apps.messaging import views as messaging
from apps.patients.views import PatientViewSet
from apps.scheduling import views as scheduling

router = DefaultRouter(trailing_slash=False)
# Operacional
router.register("patients", PatientViewSet)
router.register("professionals", scheduling.ProfessionalViewSet)
router.register("services", scheduling.ServiceViewSet)
router.register("appointments", scheduling.AppointmentViewSet)
router.register("waitlist", scheduling.WaitlistViewSet)
router.register("records", clinical.MedicalRecordViewSet)
router.register("documents", clinical.ClinicalDocumentViewSet)
router.register("photos", clinical.ClinicalPhotoViewSet)
router.register("inventory", InventoryItemViewSet)
router.register("forms", engagement.FormTemplateViewSet)
router.register("form-responses", engagement.FormResponseViewSet)
router.register("surveys", engagement.SurveyViewSet)
# Financeiro
router.register("transactions", finance.TransactionViewSet)
router.register("charges", finance.ChargeViewSet)
router.register("payouts", finance.PayoutViewSet)
router.register("invoices", finance.InvoiceViewSet)
# Comercial
router.register("stages", commercial.StageViewSet)
router.register("leads", commercial.LeadViewSet)
router.register("campaigns", commercial.CampaignViewSet)
router.register("quotes", commercial.QuoteViewSet)
router.register("packages", commercial.PackageViewSet)
# WhatsApp + IA
router.register("conversations", messaging.ConversationViewSet)
router.register("knowledge", messaging.KnowledgeViewSet)
router.register("ai/actions", ai.AiActionViewSet)
router.register("ai/automations", ai.AutomationViewSet)
# Conta
router.register("team", accounts.MemberViewSet, basename="team")
router.register("audit", accounts.AuditLogViewSet)

api = [
    path("auth/login", accounts.LoginView.as_view()),
    path("auth/refresh", TokenRefreshView.as_view()),
    path("auth/signup", accounts.signup),
    path("auth/me", accounts.me),
    path("auth/pin", accounts.set_pin),
    path("permissions", accounts.permission_catalog),
    path("clinic", accounts.ClinicView.as_view()),
    path("dashboard", DashboardView.as_view()),
    path("finance/summary", finance.SummaryView.as_view()),
    path("finance/cash", finance.CashView.as_view()),
    path("ai/stats", ai.stats),
    path("ai/assistant", ai.assistant),
    path("ai/explain-finance", ai.explain_finance),
    path("ai/status", ai.status_view),
    # Públicas (sem login)
    path("public/clinics/<slug:slug>", engagement.public_clinic),
    path("public/clinics/<slug:slug>/slots", engagement.public_slots),
    path("public/clinics/<slug:slug>/book", engagement.public_book),
    path("public/forms/<str:token>", engagement.public_form),
    path("public/surveys/<str:token>", engagement.public_survey),
    path("webhooks/whatsapp/<slug:slug>", messaging.whatsapp_webhook),
    path("", include(router.urls)),
]

urlpatterns = [
    path("admin/", admin.site.urls),
    path("api/", include(api)),
]
