from fastapi import APIRouter, Depends
from sqlmodel import Session, select, func
from app.database import get_session
from app.models import LogEntry, SecurityIncident, IncidentStatus, User
from datetime import datetime, timedelta
from app.auth import get_current_user

router = APIRouter()

@router.get("/metrics")
def get_dashboard_metrics(session: Session = Depends(get_session), current_user: User = Depends(get_current_user)):
    org_id = current_user.organization_id
    
    # Incident Counts (Scoped to Org)
    total_incidents = session.exec(select(func.count(SecurityIncident.id)).where(SecurityIncident.organization_id == org_id)).one()
    open_incidents = session.exec(select(func.count(SecurityIncident.id)).where(SecurityIncident.status == IncidentStatus.OPEN, SecurityIncident.organization_id == org_id)).one()
    
    # Events per minute (approx last 1h / 60)
    # Or just count last 1 minute
    now = datetime.utcnow()
    one_min_ago = now - timedelta(minutes=1)
    events_last_min = session.exec(select(func.count(LogEntry.id)).where(LogEntry.timestamp >= one_min_ago, LogEntry.organization_id == org_id)).one()
    
    return {
        "total_incidents": total_incidents,
        "open_incidents": open_incidents,
        "events_per_minute": events_last_min,
        "threat_level": "HIGH" if open_incidents > 5 else "LOW" 
    }
