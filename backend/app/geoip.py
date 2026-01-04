import requests
from typing import Optional, Dict

# Using ip-api.com for free geolocation (Rate limited: 45 req/min)
# In production, use MaxMind GeoIP2 DB locally or specific API Key

BASE_URL = "http://ip-api.com/json/"

def get_ip_location(ip: str) -> Optional[Dict]:
    """
    Returns dict with lat, lon, country, city for a given IP.
    Returns None if private IP or error.
    """
    # Skip private IPs
    if ip.startswith(("192.168.", "10.", "127.", "172.16.")):
        return None
        
    try:
        response = requests.get(f"{BASE_URL}{ip}", timeout=3)
        if response.status_code == 200:
            data = response.json()
            if data.get("status") == "success":
                return {
                    "lat": data.get("lat"),
                    "lon": data.get("lon"),
                    "country": data.get("country"),
                    "city": data.get("city"),
                    "isp": data.get("isp")
                }
    except Exception as e:
        print(f"GeoIP Error for {ip}: {e}")
    
    return None
