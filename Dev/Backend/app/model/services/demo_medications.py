"""Fictional local-demo prescriptions; never enabled by default."""
from datetime import UTC, datetime, time
from sqlalchemy import select
from app.model.entities import Medication
from app.model.entities.medication import EVERY_DAY
from app.model.services.medication_service import create_medication

DEMO_MEDICATIONS = [
    {
        "name": "Lisinopril",
        "dosage": "10 mg",
        "instructions": "For blood pressure",
        "refills_remaining": 2,
        "times": ["08:00"],
    },
    {
        "name": "Metformin",
        "dosage": "500 mg",
        "instructions": "Take with food",
        "refills_remaining": 3,
        "times": ["08:00", "20:00"],
    },
    {
        "name": "Carvedilol",
        "dosage": "6.25 mg",
        "instructions": "Take with food",
        "refills_remaining": 1,
        "times": ["08:00", "20:00"],
    },
    {
        "name": "Atorvastatin",
        "dosage": "20 mg",
        "instructions": "Take in the evening",
        "refills_remaining": 0,
        "times": ["20:00"],
    },
]


def add_demo_medications(db, user):
    """Add missing examples without committing or changing existing prescriptions."""
    existing = set(db.scalars(select(Medication.name).where(Medication.user_id == user.id)))
    added = 0
    for item in DEMO_MEDICATIONS:
        if item["name"] in existing:
            continue
        create_medication(db, user.id, name=item["name"], dosage=item["dosage"],
            instructions=item["instructions"], refills_remaining=item["refills_remaining"],
            schedules=[(time.fromisoformat(value), list(EVERY_DAY)) for value in item["times"]],
            now=datetime.now(UTC))
        added += 1
    return added
