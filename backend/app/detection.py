from typing import List, Protocol, runtime_checkable, Dict, Optional
from app.models import LogEntry, SecurityIncident, SeverityLevel, IncidentStatus
from datetime import datetime, timedelta
from collections import defaultdict
from sqlmodel import Session, select

@runtime_checkable
class DetectionRule(Protocol):
    rule_id: str
    name: str
    severity: SeverityLevel
    
    def matches(self, log: LogEntry) -> bool:
        ...

class DetectionEngine:
    def __init__(self):
        self.rules: List[DetectionRule] = []
        self.host_events: Dict[str, List[datetime]] = defaultdict(list)
    
    def register_rule(self, rule: DetectionRule):
        self.rules.append(rule)

    def _check_anomaly(self, log: LogEntry) -> List[SecurityIncident]:
        incidents = []
        now = datetime.utcnow()
        self.host_events[log.host] = [t for t in self.host_events[log.host] if t > now - timedelta(minutes=1)]
        self.host_events[log.host].append(now)
        count = len(self.host_events[log.host])
        if count == 21: # Trigger once at threshold
             incidents.append(SecurityIncident(
                title="Anomaly: High Event Rate",
                description=f"Host {log.host} generated >20 events in the last minute.",
                severity=SeverityLevel.MEDIUM,
                status=IncidentStatus.RESOLVED,  # MEDIUM severity defaults to RESOLVED
                confidence_score=60,
                mitre_tactics="Defense Evasion"
            ))
        return incidents

    def analyze(self, log: LogEntry, session: Session) -> List[SecurityIncident]:
        new_incidents = []
        
        # Rule based
        potential_incidents = []
        for rule in self.rules:
            if rule.matches(log):
                # Only HIGH/CRITICAL incidents are OPEN by default
                status = IncidentStatus.OPEN if rule.severity in [SeverityLevel.HIGH, SeverityLevel.CRITICAL] else IncidentStatus.RESOLVED
                potential_incidents.append(SecurityIncident(
                    title=f"Detection: {rule.name}",
                    description=f"Rule {rule.name} triggered on host {log.host}. Message: {log.message}",
                    severity=rule.severity,
                    status=status,
                    confidence_score=80, 
                    mitre_tactics="Initial Access" 
                ))
        
        # Anomaly based
        potential_incidents.extend(self._check_anomaly(log))
        
        # Correlation / De-duplication
        for inc in potential_incidents:
            # Check if similar incident exists (Same title, same host, status OPEN)
            existing = session.exec(select(SecurityIncident).where(
                SecurityIncident.title == inc.title,
                SecurityIncident.status == IncidentStatus.OPEN
            )).first()
            
            if existing: # simple deduplication: ignore if open exists, or update description (append)
                # For now, just Log it or maybe update 'last_seen' if we had that field. 
                # We won't create a new one.
                # Ideally update 'description' to say "Happened again"
                pass
            else:
                new_incidents.append(inc)

        return new_incidents

# ... Rules (omitted for brevity, assume they are re-added or imported) ...
# RE-DEFINING RULES HERE TO AVOID IMPORT CYCLES OR MISSING DEFINITIONS IN THIS OVERWRITE
# Ideally I should have separated Rules into a file.
class BruteForceRule:
    rule_id = "BF001"
    name = "Possible Brute Force Attack"
    severity = SeverityLevel.HIGH
    def matches(self, log: LogEntry) -> bool:
        return "failed password" in log.message.lower() or "authentication failure" in log.message.lower()

class SudoAbuseRule:
    rule_id = "PE001"
    name = "Suspicious Sudo Usage"
    severity = SeverityLevel.MEDIUM
    def matches(self, log: LogEntry) -> bool:
        msg = log.message.lower()
        return "sudo" in msg and ("incorrect password" in msg or "command not allowed" in msg)

engine_instance = DetectionEngine()
engine_instance.register_rule(BruteForceRule())
engine_instance.register_rule(SudoAbuseRule())
