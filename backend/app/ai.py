from typing import Optional
from app.models import SecurityIncident
from app.llm import get_llm_provider

class AIService:
    def __init__(self):
        self.llm = get_llm_provider()

    def generate_explanation(self, incident: SecurityIncident, llm_config: Optional[dict] = None) -> str:
        prompt = f"""
        You are a Level 3 SOC Analyst. Analyze the following security incident:
        Title: {incident.title}
        Description: {incident.description}
        Severity: {incident.severity}
        
        Explain why this is dangerous and what is happening in plain English.
        """
        provider = get_llm_provider(llm_config) if llm_config else self.llm
        return provider.generate(prompt)

    def generate_remediation(self, incident: SecurityIncident, llm_config: Optional[dict] = None) -> str:
        prompt = f"""
        You are a Level 3 SOC Analyst. Suggest remediation steps for:
        Title: {incident.title}
        Description: {incident.description}
        
        Provide a numbered list of actionable steps.
        """
        provider = get_llm_provider(llm_config) if llm_config else self.llm
        return provider.generate(prompt)

ai_service = AIService()
