"""Promote an existing user to admin:  python make_admin.py <username>"""

import sys

from sqlmodel import Session, select

from app.db import engine, init_db
from app.models import User

if len(sys.argv) != 2:
    sys.exit(__doc__)
init_db()
with Session(engine) as s:
    user = s.exec(select(User).where(User.username == sys.argv[1].lower())).first()
    if not user:
        sys.exit(f"No user called '{sys.argv[1]}'. Register first, then run this again.")
    user.is_admin = True
    s.commit()
    print(f"{user.username} is now an admin.")
