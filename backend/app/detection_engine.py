import json
from app.models import DetectionRule, LogEntry, ResponseAction
from app.response_service import response_executor
from sqlmodel import Session, select
import logging

logger = logging.getLogger(__name__)

class RuleEngine:
    def __init__(self):
        pass

    def evaluate(self, log: LogEntry, session: Session):
        """
        Evaluate a single log against all enabled rules.
        """
        rules = session.exec(select(DetectionRule).where(DetectionRule.enabled == True)).all()
        
        for rule in rules:
            try:
                if self._check_rule(rule, log):
                    logger.warning(f"Rule Triggered: {rule.name}")
                    self._trigger_response(rule, log, session)
            except Exception as e:
                logger.error(f"Error evaluating rule {rule.name}: {e}")

    def _check_rule(self, rule: DetectionRule, log: LogEntry) -> bool:
        """
        Parse rule logic JSON and check against log.
        Logic format example: {"field": "message", "operator": "contains", "value": "failed"}
        """
        try:
            logic = json.loads(rule.logic)
            field = logic.get("field")
            operator = logic.get("operator")
            value = logic.get("value")
            
            # map log attributes
            log_data = log.dict()
            field_value = log_data.get(field)
            
            if field_value is None:
                return False

            if operator == "equals":
                return str(field_value) == str(value)
            elif operator == "contains":
                return str(value).lower() in str(field_value).lower()
            elif operator == "starts_with":
                return str(field_value).startswith(str(value))
            
            return False
            
        except json.JSONDecodeError:
            logger.error(f"Invalid JSON logic in rule {rule.id}")
            return False

    def _trigger_response(self, rule: DetectionRule, log: LogEntry, session: Session):
        """
        Create incident and trigger linked response action.
        """
        # Create Incident (Optionally, or just alert)
        # For simplicity, let's say we check if an action is linked
        context = {
            "rule_name": rule.name,
            "rule_id": rule.id,
            "log_id": log.id,
            "message": log.message,
            "host": log.host,
            "timestamp": str(log.timestamp)
        }

        if rule.action_id:
            action = session.get(ResponseAction, rule.action_id)
            if action:
                response_executor.execute_action(action, context)
        
        # In a full SOC, you'd also creating a SecurityIncident in DB here.
        # But for scope, we just focused on the "Response Action" part.

rule_engine = RuleEngine()
