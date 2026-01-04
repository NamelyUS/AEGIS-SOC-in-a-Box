from datetime import datetime
from typing import Optional, List
from enum import Enum
from sqlmodel import Field, SQLModel, Relationship

class SeverityLevel(str, Enum):
    INFO = "INFO"
    LOW = "LOW"
    MEDIUM = "MEDIUM"
    HIGH = "HIGH"
    CRITICAL = "CRITICAL"

class LogSource(str, Enum):
    SYSLOG = "SYSLOG"
    WINDOWS_EVENT = "WINDOWS_EVENT"
    AUTH_LOG = "AUTH_LOG"
    NETWORK_TRAFFIC = "NETWORK_TRAFFIC"
    APPLICATION = "APPLICATION"

class PermissionRole(str, Enum):
    ADMIN = "ADMIN"
    ANALYST = "ANALYST"
    VIEWER = "VIEWER"

class User(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    username: str = Field(index=True, unique=True)
    password_hash: str
    role: PermissionRole = Field(default=PermissionRole.ANALYST)
    organization_id: str = Field(default="default_org", index=True)
    is_active: bool = Field(default=True)

class AuditLog(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    user_id: int
    action: str
    target_resource: str
    timestamp: datetime = Field(default_factory=datetime.utcnow)
    organization_id: str = Field(default="default_org")

class LogEntry(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    timestamp: datetime = Field(default_factory=datetime.utcnow, index=True)
    source: LogSource
    host: str = Field(index=True)
    process_name: Optional[str] = None
    message: str
    raw_content: str
    processed: bool = Field(default=False)
    organization_id: str = Field(default="default_org", index=True)

class IncidentStatus(str, Enum):
    OPEN = "OPEN"
    INVESTIGATING = "INVESTIGATING"
    CONTAINED = "CONTAINED"
    RESOLVED = "RESOLVED"
    FALSE_POSITIVE = "FALSE_POSITIVE"

class IOCType(str, Enum):
    IP = "IP"
    DOMAIN = "DOMAIN"
    MD5 = "MD5"
    SHA256 = "SHA256"

class IOC(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    type: IOCType
    value: str = Field(index=True, unique=True)
    severity: SeverityLevel
    source: str = Field(default="Manual")
    description: Optional[str] = None
    created_at: datetime = Field(default_factory=datetime.utcnow)
    organization_id: str = Field(default="default_org", index=True)

class SecurityIncident(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    title: str
    description: str
    severity: SeverityLevel
    status: IncidentStatus = Field(default=IncidentStatus.OPEN)
    created_at: datetime = Field(default_factory=datetime.utcnow)
    confidence_score: int = Field(default=0)
    threat_intel_score: Optional[int] = Field(default=None)
    ips_involved: Optional[str] = Field(default=None)
    
    # Phase 12: MITRE & Campaigns
    mitre_tactic_id: Optional[str] = Field(default=None) # e.g. TA0001
    campaign_id: Optional[int] = Field(default=None, foreign_key="campaign.id")

    # AI Analysis fields
    ai_summary: Optional[str] = None
    remediation_steps: Optional[str] = None
    organization_id: str = Field(default="default_org", index=True)

class Campaign(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    name: str
    description: Optional[str] = None
    status: str = Field(default="ACTIVE") # ACTIVE, CLOSED
    created_at: datetime = Field(default_factory=datetime.utcnow)
    organization_id: str = Field(default="default_org", index=True)

class ActionType(str, Enum):
    EMAIL = "EMAIL"
    WEBHOOK = "WEBHOOK"
    BLOCK_IP = "BLOCK_IP"

class ResponseAction(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    name: str
    type: ActionType
    target: str
    is_active: bool = Field(default=True)
    organization_id: str = Field(default="default_org", index=True)

class DetectionRule(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    name: str
    description: Optional[str] = None
    severity: SeverityLevel
    logic: str 
    action_id: Optional[int] = Field(default=None, foreign_key="responseaction.id")
    enabled: bool = Field(default=True)
    created_at: datetime = Field(default_factory=datetime.utcnow)
    organization_id: str = Field(default="default_org", index=True)

class Protocol(str, Enum):
    TCP = "TCP"
    UDP = "UDP"
    ICMP = "ICMP"
    HTTP = "HTTP"
    HTTPS = "HTTPS"
    SSH = "SSH"
    DNS = "DNS"

class NetworkFlow(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    timestamp: datetime = Field(default_factory=datetime.utcnow, index=True)
    src_ip: str
    dst_ip: str
    src_port: int
    dst_port: int
    protocol: Protocol
    bytes_transferred: int
    packets: int
    is_suspicious: bool = Field(default=False)
    organization_id: str = Field(default="default_org", index=True)
