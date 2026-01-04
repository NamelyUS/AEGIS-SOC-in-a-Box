from fastapi import APIRouter, Depends, HTTPException
from sqlmodel import Session, select
from app.database import get_session
from app.models import IOC, User, LogEntry
from app.threat_intel import threat_intel_service
from typing import List
from app.auth import get_current_user

router = APIRouter()

@router.get("/threat-intel/iocs", response_model=List[IOC])
def list_iocs(limit: int = 100, session: Session = Depends(get_session), current_user: User = Depends(get_current_user)):
    return session.exec(select(IOC).where(IOC.organization_id == current_user.organization_id).order_by(IOC.created_at.desc()).limit(limit)).all()

@router.post("/threat-intel/iocs", response_model=IOC)
def add_ioc(ioc: IOC, session: Session = Depends(get_session), current_user: User = Depends(get_current_user)):
    ioc.organization_id = current_user.organization_id
    try:
        session.add(ioc)
        session.commit()
        session.refresh(ioc)
        return ioc
    except Exception as e:
        raise HTTPException(status_code=400, detail="IOC already exists or invalid data")

@router.delete("/threat-intel/iocs/{ioc_id}")
def delete_ioc(ioc_id: int, session: Session = Depends(get_session), current_user: User = Depends(get_current_user)):
    ioc = session.get(IOC, ioc_id)
    if not ioc or ioc.organization_id != current_user.organization_id:
        raise HTTPException(status_code=404, detail="IOC not found")
    session.delete(ioc)
    session.commit()
    return {"status": "deleted"}

@router.get("/threat-intel/lookup")
def lookup_ip(ip: str, current_user: User = Depends(get_current_user)): # Require auth but no db access needed
    return threat_intel_service.check_ip_reputation(ip)

@router.post("/threat-intel/scan-logs")
def scan_logs_for_matches(session: Session = Depends(get_session), current_user: User = Depends(get_current_user)):
    """
    Scans the last 1000 logs against known IOCs for the user's organization.
    """
    # Get active IOCs for this org
    iocs = session.exec(select(IOC).where(IOC.organization_id == current_user.organization_id)).all()
    if not iocs:
        return {"hits": [], "hits_count": 0}
    
    # Get recent logs for this org
    logs = session.exec(select(LogEntry).where(LogEntry.organization_id == current_user.organization_id).order_by(LogEntry.timestamp.desc()).limit(1000)).all()
    
    hits = []
    # Naive O(N*M) scan - optimization would use set intersection or DB Join
    ioc_values = {ioc.value: ioc for ioc in iocs}
    
    for log in logs:
        # Check source IP
        if log.host in ioc_values:
            hits.append({
                "timestamp": log.timestamp,
                "host": log.host,
                "matched_ioc": log.host,
                "ioc_type": ioc_values[log.host].type,
                "message": log.message
            })
            continue # Don't match twice for same log
            
        # Very simple message text scan (slow but effective for demo)
        # Check if any domain/hash IOC is present in message
        for ioc_val, ioc in ioc_values.items():
            if ioc_val in log.message:
                hits.append({
                    "timestamp": log.timestamp,
                    "host": log.host,
                    "matched_ioc": ioc_val,
                    "ioc_type": ioc.type,
                    "message": log.message
                })
                break

    return {"hits_count": len(hits), "hits": hits}
