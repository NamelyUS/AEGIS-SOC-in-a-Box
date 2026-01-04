from fastapi import APIRouter, Depends, HTTPException, Request, BackgroundTasks
from typing import List
from sqlmodel import Session
from app.database import get_session
from app.models import LogEntry, LogSource
from datetime import datetime
from app.parsers import parse_syslog
from app.api.websockets import manager
from app.detection_engine import rule_engine

router = APIRouter()

@router.post("/logs", response_model=LogEntry)
def ingest_log(log: LogEntry, session: Session = Depends(get_session)):
    """
    Ingest a single log entry.
    """
    try:
        # If timestamp is missing, use current time (handled by default factory if None passed, but model requires it? No, default factory)
        # However, Pydantic might validate. The model has default factory.
        
        session.add(log)
        session.commit()
        session.refresh(log)
        
        # Run Detection
        from app.detection import engine_instance
        # Pass session for correlation checks
        incidents = engine_instance.analyze(log, session)
        for incident in incidents:
            session.add(incident)
        if incidents:
            session.commit()
            
        return log
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))

@router.post("/logs/batch", response_model=List[LogEntry])
def ingest_logs_batch(logs: List[LogEntry], session: Session = Depends(get_session)):
    """
    Ingest a batch of log entries.
    """
    try:
        for log in logs:
            session.add(log)
        session.commit()
        # Refreshing all might be expensive, just return input or ids?
        # For now, let's just return what we have (ids won't be populated unless refreshed)
        # We will refresh strictly if needed, or just return success status for batch to save perf.
        # But response_model is List[LogEntry].
        for log in logs:
             session.refresh(log)
        return logs
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))
