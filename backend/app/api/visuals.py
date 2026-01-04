from fastapi import APIRouter, Depends, UploadFile, File, HTTPException
from sqlmodel import Session, select
from app.database import get_session
from app.models import SecurityIncident, Campaign, User, LogEntry
from app.auth import get_current_user
from app.pcap_analysis import analyze_pcap
from app.geoip import get_ip_location
from typing import List
import shutil
import os
import uuid

router = APIRouter()

# --- PCAP Analysis ---
UPLOAD_DIR = "/tmp/soc_pcaps"
os.makedirs(UPLOAD_DIR, exist_ok=True)

@router.post("/visuals/pcap/upload")
async def upload_pcap(file: UploadFile = File(...), current_user: User = Depends(get_current_user)):
    file_id = str(uuid.uuid4())
    file_path = f"{UPLOAD_DIR}/{file_id}_{file.filename}"
    
    with open(file_path, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)
        
    # Analyze immediately
    result = analyze_pcap(file_path)
    
    # Clean up file after analysis? Or keep for session? 
    # For now, keep.
    return result


# --- Geo Mapping ---

@router.get("/visuals/map/attacks")
def get_attack_map(session: Session = Depends(get_session), current_user: User = Depends(get_current_user)):
    """
    Returns source locations of recent attacks/incidents.
    """
    # Get recent incidents (last 100)
    incidents = session.exec(select(SecurityIncident).where(SecurityIncident.organization_id == current_user.organization_id).limit(100)).all()
    
    locations = []
    # Using a cache would be smart here
    
    for inc in incidents:
        if inc.ips_involved:
            # First IP only for simplicity
            ip = inc.ips_involved.split(",")[0].strip()
            loc = get_ip_location(ip)
            if loc:
                locations.append({
                    "name": inc.title,
                    "coordinates": [loc['lon'], loc['lat']],
                    "ip": ip,
                    "country": loc['country']
                })
    
    # Also verify Logs? Too many requests to external API. 
    # Just incidents is safer for free API rate limits.
    
    return locations


# --- Campaign / Kill Chain ---

@router.get("/visuals/campaigns", response_model=List[Campaign])
def list_campaigns(session: Session = Depends(get_session), current_user: User = Depends(get_current_user)):
    return session.exec(select(Campaign).where(Campaign.organization_id == current_user.organization_id)).all()

@router.post("/visuals/campaigns", response_model=Campaign)
def create_campaign(campaign: Campaign, session: Session = Depends(get_session), current_user: User = Depends(get_current_user)):
    campaign.organization_id = current_user.organization_id
    session.add(campaign)
    session.commit()
    session.refresh(campaign)
    return campaign
