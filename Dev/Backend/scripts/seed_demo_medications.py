"""Add fictional demo prescriptions to an explicitly selected local demo account.

Run: python -m scripts.seed_demo_medications --user-id <older-adult UUID>
Existing medicines and refill counts are preserved. Never use for real patients.
"""
import argparse
import uuid
from datetime import UTC, datetime

from sqlalchemy import select
from app.db import SessionLocal
from app.model.entities import User
from scripts.seed import seed_medications


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    target = parser.add_mutually_exclusive_group(required=True)
    target.add_argument('--user-id', type=uuid.UUID)
    target.add_argument('--all', action='store_true', help='Populate all local older-adult demo accounts')
    args = parser.parse_args()
    with SessionLocal() as db:
        if args.all:
            for user in db.scalars(select(User).where(User.role == 'older_adult')).all():
                medicines, doses = seed_medications(db, user, datetime.now(UTC))
                print(f'{user.display_name}: {medicines} medications added; {doses} doses added.')
            return
        user = db.get(User, args.user_id)
        if user is None or user.role != 'older_adult':
            parser.error('Choose an existing older-adult demo account.')
        medicines, doses = seed_medications(db, user, datetime.now(UTC))
        print(f'Demo prescriptions for {user.display_name}: {medicines} added; {doses} doses added.')


if __name__ == '__main__':
    main()
