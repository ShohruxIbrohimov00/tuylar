"""busy slots

Revision ID: c807fdf892e7
Revises: 3467d8775dc2
Create Date: 2026-12-02 03:22:21.816277
"""
from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op


revision: str = 'c807fdf892e7'
down_revision: str | None = '3467d8775dc2'
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


SLOT = sa.Enum('morning', 'afternoon', 'evening', name='busyslot', native_enum=False, create_constraint=True, length=20)


def upgrade() -> None:
    # Eski qatorlar = butun kun band: har biri 3 ta qismga kengayadi
    op.add_column('vendor_busy_dates', sa.Column('slot', SLOT, nullable=False, server_default='morning'))
    op.drop_constraint('pk_vendor_busy_dates', 'vendor_busy_dates', type_='primary')
    op.create_primary_key('pk_vendor_busy_dates', 'vendor_busy_dates', ['vendor_id', 'date', 'slot'])
    op.execute("""
        INSERT INTO vendor_busy_dates (vendor_id, date, note, slot)
        SELECT vendor_id, date, note, s FROM vendor_busy_dates, unnest(ARRAY['afternoon', 'evening']) AS s
    """)
    op.alter_column('vendor_busy_dates', 'slot', server_default=None)


def downgrade() -> None:
    op.drop_constraint('pk_vendor_busy_dates', 'vendor_busy_dates', type_='primary')
    op.execute("DELETE FROM vendor_busy_dates WHERE slot <> 'morning'")
    op.create_primary_key('pk_vendor_busy_dates', 'vendor_busy_dates', ['vendor_id', 'date'])
    op.drop_column('vendor_busy_dates', 'slot')
