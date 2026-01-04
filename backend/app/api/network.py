from fastapi import APIRouter, Depends
from sqlmodel import Session, select, func
from app.database import get_session
from app.models import NetworkFlow, User
from typing import List
from datetime import datetime, timedelta
from app.auth import get_current_user

router = APIRouter()

from app.network_scanner import scanner

@router.get("/network/flows", response_model=List[NetworkFlow])
def get_network_flows(limit: int = 100, session: Session = Depends(get_session), current_user: User = Depends(get_current_user)):
    return session.exec(select(NetworkFlow).where(NetworkFlow.organization_id == current_user.organization_id).order_by(NetworkFlow.timestamp.desc()).limit(limit)).all()

@router.get("/network/topology")
def get_network_topology():
    return scanner.scan()

@router.get("/network/stats")
def get_network_stats(session: Session = Depends(get_session), current_user: User = Depends(get_current_user)):
    # Stats for last 5 minutes
    now = datetime.utcnow()
    five_min_ago = now - timedelta(minutes=5)
    
    # Total Bytes
    total_bytes = session.exec(select(func.sum(NetworkFlow.bytes_transferred)).where(NetworkFlow.timestamp >= five_min_ago)).one() or 0
    
    # Top Talkers (Source IPs)
    # SQLite slightly limited on group by in some versions via SQLModel direct, raw SQL easier for Aggregates in simple demo
    # But let's try python aggregation for simplicity if volume low, or correct query
    
    recent_flows = session.exec(select(NetworkFlow).where(NetworkFlow.timestamp >= five_min_ago)).all()
    
    top_sources = {}
    protocol_dist = {}
    
    for flow in recent_flows:
        top_sources[flow.src_ip] = top_sources.get(flow.src_ip, 0) + flow.bytes_transferred
        protocol_dist[flow.protocol] = protocol_dist.get(flow.protocol, 0) + 1
        
    sorted_sources = sorted(top_sources.items(), key=lambda x: x[1], reverse=True)[:5]
    
    return {
        "total_bandwidth_5m": total_bytes,
        "top_sources": [{"ip": k, "bytes": v} for k, v in sorted_sources],
        "protocol_distribution": protocol_dist
    }
