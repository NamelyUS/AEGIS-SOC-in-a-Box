from fastapi import APIRouter, Depends, Query
from sqlmodel import Session, select, func
from app.database import get_session
from app.models import LogEntry, LogSource, User
from typing import List, Optional
from datetime import datetime
from pydantic import BaseModel
from app.auth import get_current_user

class LogResponse(BaseModel):
    items: List[LogEntry]
    total: int

router = APIRouter()

@router.get("/logs", response_model=LogResponse)
def search_logs(
    query: Optional[str] = None,
    source: Optional[LogSource] = None,
    host: Optional[str] = None,
    start_time: Optional[datetime] = None,
    end_time: Optional[datetime] = None,
    limit: int = 100,
    offset: int = 0,
    session: Session = Depends(get_session),
    current_user: User = Depends(get_current_user)
):
    # Base query with Org Filter
    base_query = select(LogEntry).where(LogEntry.organization_id == current_user.organization_id)
    
    # Apply filters
    if query:
        base_query = base_query.where(LogEntry.message.contains(query))
    if source:
        base_query = base_query.where(LogEntry.source == source)
    if host:
        # Simple exact match or partial if desired. Let's do partial for flexibility
        base_query = base_query.where(LogEntry.host.contains(host))
    if start_time:
        base_query = base_query.where(LogEntry.timestamp >= start_time)
    if end_time:
        base_query = base_query.where(LogEntry.timestamp <= end_time)

    # Count Query
    # Efficient count might differ but roughly:
    count_query = select(func.count()).select_from(base_query.subquery())
    total = session.exec(count_query).one()

    # Pagination
    logs = session.exec(base_query.order_by(LogEntry.timestamp.desc()).offset(offset).limit(limit)).all()
    
    return LogResponse(items=logs, total=total)
