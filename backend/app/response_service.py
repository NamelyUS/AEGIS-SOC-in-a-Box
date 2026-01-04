import logging
import requests
from app.models import ResponseAction, ActionType
from typing import Dict, Any

logger = logging.getLogger(__name__)

class ResponseExecutor:
    def execute_action(self, action: ResponseAction, context: Dict[str, Any]):
        """
        Execute the defined response action with context (e.g., incident details).
        """
        if not action.is_active:
            logger.info(f"Skipping disabled action: {action.name}")
            return

        try:
            if action.type == ActionType.WEBHOOK:
                self._execute_webhook(action, context)
            elif action.type == ActionType.EMAIL:
                self._execute_email(action, context)
            elif action.type == ActionType.BLOCK_IP:
                self._execute_block_ip(action, context)
            else:
                logger.warning(f"Unknown action type: {action.type}")
        except Exception as e:
            logger.error(f"Failed to execute action {action.name}: {e}")

    def _execute_webhook(self, action: ResponseAction, context: Dict):
        """
        Send a POST request to the webhook URL.
        """
        logger.info(f"Triggering Webhook: {action.target}")
        # In a real app, you might want to format the payload differently
        payload = {
            "alert": "Security Incident Detected",
            "rule": context.get("rule_name", "Unknown"),
            "data": context
        }
        # Timeout set to avoid blocking
        requests.post(action.target, json=payload, timeout=5)

    def _execute_email(self, action: ResponseAction, context: Dict):
        """
        Mock email sending.
        """
        logger.info(f"Sending Email to {action.target}")
        logger.info(f"Subject: Security Alert - {context.get('rule_name')}")
        logger.info(f"Body: {context}")

    def _execute_block_ip(self, action: ResponseAction, context: Dict):
        """
        Mock IP blocking (Firewall integration).
        """
        attacker_ip = context.get("src_ip") or context.get("host")
        if attacker_ip:
            logger.warning(f"BLOCKING IP: {attacker_ip} on mock firewall.")
            # Here you would call AWS WAF, iptables, or Palo Alto API
        else:
            logger.info("No IP found in context to block.")

response_executor = ResponseExecutor()
