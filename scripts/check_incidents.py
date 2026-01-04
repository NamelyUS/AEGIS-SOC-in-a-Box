from sqlmodel import Session, select, create_engine
from app.models import SecurityIncident

sqlite_file_name = "backend/database.db"
sqlite_url = f"sqlite:///{sqlite_file_name}"
engine = create_engine(sqlite_url)

with Session(engine) as session:
    incidents = session.exec(select(SecurityIncident)).all()
    print(f"Found {len(incidents)} incidents:")
    for inc in incidents:
        print(f"- [{inc.severity}] {inc.title}: {inc.description}")
