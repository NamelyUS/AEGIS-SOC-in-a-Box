import os
import requests
from typing import Optional, Dict
import logging

logger = logging.getLogger(__name__)

class ThreatIntelService:
    def __init__(self, api_key: Optional[str] = None):
        self.api_key = api_key or os.getenv("ABUSEIPDB_API_KEY")
        self.base_url = "https://api.abuseipdb.com/api/v2"

    def check_ip_reputation(self, ip: str) -> Dict:
        """
        Check IP reputation using AbuseIPDB if API key is present,
        otherwise return a mock response.
        """
        if not self.api_key:
            return self._mock_check(ip)

        try:
            headers = {
                'Key': self.api_key,
                'Accept': 'application/json'
            }
            params = {
                'ipAddress': ip,
                'maxAgeInDays': 90
            }
            response = requests.get(f"{self.base_url}/check", headers=headers, params=params, timeout=5)
            if response.status_code == 200:
                data = response.json()['data']
                return {
                    "ip": ip,
                    "score": data.get('abuseConfidenceScore', 0),
                    "reports": data.get('totalReports', 0),
                    "country": data.get('countryCode', 'Unknown'),
                    "isp": data.get('isp', 'Unknown'),
                    "source": "AbuseIPDB"
                }
            else:
                logger.error(f"AbuseIPDB Error: {response.text}")
                return self._mock_check(ip, error="API Error")
        except Exception as e:
            logger.error(f"Threat Intel Check Failed: {e}")
            return self._mock_check(ip, error="Connection Failed")

    def _mock_check(self, ip: str, error: str = None) -> Dict:
        """
        Mock response for development or when API key is missing.
        Simulates malicious ips for specific test cases (e.g., '1.2.3.4').
        """
        score = 0
        reports = 0
        
        # Test Case: 1.2.3.4 is always bad in our mock world
        if ip == "1.2.3.4" or ip.startswith("192.168.1.200"):
            score = 85
            reports = 42
        
        # Randomish deterministic score based on last octet if desired, 
        # but simple is better.
        
        return {
            "ip": ip,
            "score": score,
            "reports": reports,
            "country": "Unknown (Mock)",
            "isp": "Mock ISP",
            "source": "Mock System",
            "note": f"Using Mock Data ({error})" if error else "Using Mock Data (No API Key)"
        }

threat_intel_service = ThreatIntelService()
