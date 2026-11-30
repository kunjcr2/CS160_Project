"""FastAPI application and composition root.

Run from Dev/Backend:  uvicorn app.main:app --reload --port 5000
"""

from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.adapters.healthcare.interface import HealthcareProvider
from app.adapters.healthcare.mock import MockHealthcareProvider
from app.adapters.messaging.interface import CareMessagingProvider
from app.adapters.messaging.mock import MockCareMessaging
from app.adapters.pharmacy.interface import PharmacyProvider
from app.adapters.pharmacy.mock import MockPharmacy
from app.config import settings
from app.controllers import (
    actions,
    appointments,
    assistance,
    auth,
    consents,
    health,
    medications,
    messages,
    notifications,
    older_adults,
    refills,
    users,
)
from app.controllers.conversation.chat import router as chat_router
from app.controllers.conversation.endpoints import router as conversation_router
from app.controllers.speech import router as speech_router
from app.model import subscribers
from app.workers import reminders


@asynccontextmanager
async def lifespan(app: FastAPI):
    stop_worker = reminders.start_in_background() if settings.run_reminder_worker else None
    yield
    if stop_worker:
        stop_worker.set()


def build_healthcare_provider() -> HealthcareProvider:
    """Factory: choose the doctor's-office system from settings (plan §4).

    Only the mock exists today. A real FHIR client would be chosen here later,
    and no other code would change.
    """
    return MockHealthcareProvider(
        latency_ms=settings.mock_provider_latency_ms,
        failure_rate=settings.mock_provider_failure_rate,
    )


def build_messaging_provider() -> CareMessagingProvider:
    """Factory: choose the care-team messaging system (plan §4).

    Only the mock exists today, like build_healthcare_provider().
    """
    return MockCareMessaging()


def build_pharmacy_provider() -> PharmacyProvider:
    """Factory: choose the pharmacy system for refills (plan §4). Only the mock exists."""
    return MockPharmacy()


def create_app() -> FastAPI:
    subscribers.register_all()  # e.g. booking an appointment schedules its reminders
    app = FastAPI(title="Voice Assistant for Older Adults", version="0.1.0", lifespan=lifespan)
    # ONE shared doctor's office for all requests, so bookings are remembered.
    app.state.healthcare = build_healthcare_provider()
    app.state.messaging = build_messaging_provider()
    app.state.pharmacy = build_pharmacy_provider()

    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origins,
        allow_credentials=True,  # needed for the HttpOnly refresh-token cookie
        allow_methods=["*"],
        allow_headers=["*"],
    )

    # Kept at /api/health so the existing frontend keeps working.
    # Feature routers go under /api/v1.
    app.include_router(health.router, prefix="/api")
    app.include_router(auth.router, prefix="/api/v1")
    app.include_router(users.router, prefix="/api/v1")
    app.include_router(older_adults.router, prefix="/api/v1")
    app.include_router(consents.router, prefix="/api/v1")
    app.include_router(medications.router, prefix="/api/v1")
    app.include_router(messages.router, prefix="/api/v1")
    app.include_router(refills.router, prefix="/api/v1")
    app.include_router(assistance.router, prefix="/api/v1")
    app.include_router(actions.router, prefix="/api/v1")
    app.include_router(appointments.router, prefix="/api/v1")
    app.include_router(notifications.router, prefix="/api/v1")
    app.include_router(chat_router, prefix="/api/v1")
    app.include_router(conversation_router, prefix="/api/v1")
    app.include_router(speech_router, prefix="/api/v1")

    return app


app = create_app()

# Public application entry point for other servers and imports.
__all__ = ["app", "create_app"]
