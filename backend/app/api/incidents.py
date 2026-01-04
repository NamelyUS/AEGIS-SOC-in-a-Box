from fastapi import APIRouter, Depends, HTTPException, BackgroundTasks
from sqlmodel import Session, select
from app.database import get_session
from app.models import SecurityIncident, IncidentStatus, User
from app.ai import ai_service
from typing import List, Optional
from pydantic import BaseModel
from app.auth import get_current_user

router = APIRouter()

class IncidentStatusUpdate(BaseModel):
    status: str  # Accept string, we'll convert to IncidentStatus

class LLMConfig(BaseModel):
    provider: str
    model: str
    baseUrl: Optional[str] = "http://localhost:11434"

@router.get("/incidents", response_model=List[SecurityIncident])
def list_incidents(session: Session = Depends(get_session), current_user: User = Depends(get_current_user)):
    incidents = session.exec(select(SecurityIncident).where(SecurityIncident.organization_id == current_user.organization_id).order_by(SecurityIncident.created_at.desc())).all()
    return incidents

@router.get("/incidents/{incident_id}", response_model=SecurityIncident)
def get_incident(incident_id: int, session: Session = Depends(get_session), current_user: User = Depends(get_current_user)):
    incident = session.get(SecurityIncident, incident_id)
    if not incident or incident.organization_id != current_user.organization_id:
        raise HTTPException(status_code=404, detail="Incident not found")
    return incident

@router.post("/incidents/{incident_id}/analyze", response_model=SecurityIncident)
def analyze_incident(incident_id: int, config: Optional[LLMConfig] = None, session: Session = Depends(get_session)):
    incident = session.get(SecurityIncident, incident_id)
    if not incident:
        raise HTTPException(status_code=404, detail="Incident not found")
    
    # Simulate AI processing time or call async
    llm_conf_dict = config.dict() if config else None
    summary = ai_service.generate_explanation(incident, llm_config=llm_conf_dict)
    remediation = ai_service.generate_remediation(incident, llm_config=llm_conf_dict)
    
    incident.ai_summary = summary
    incident.remediation_steps = remediation
    session.add(incident)
    session.commit()
    session.refresh(incident)
    return incident

@router.patch("/incidents/{incident_id}/status", response_model=SecurityIncident)
def update_incident_status(incident_id: int, update: IncidentStatusUpdate, session: Session = Depends(get_session)):
    incident = session.get(SecurityIncident, incident_id)
    if not incident:
        raise HTTPException(status_code=404, detail="Incident not found")
    
    # Convert string to IncidentStatus enum
    try:
        new_status = IncidentStatus(update.status)
    except ValueError:
        raise HTTPException(status_code=400, detail=f"Invalid status: {update.status}")
    
    incident.status = new_status
    session.add(incident)
    session.commit()
    session.refresh(incident)
    return incident
