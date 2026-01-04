import subprocess
import re
import shutil
import logging

logger = logging.getLogger(__name__)

class NetworkScanner:
    def __init__(self):

        self.gateway = None
        self.subnet = None
        self.discovered_devices = [] # Cache for simulation
        
    def get_discovered_hosts(self):
        return self.discovered_devices
        
    def _get_default_gateway(self):
        """
        Determines the default gateway and subnet by parsing 'ip route'.
        """
        try:
            # Run 'ip route' to find default gateway
            result = subprocess.run(['ip', 'route'], capture_output=True, text=True)
            output = result.stdout
            
            # Look for 'default via <IP> ...'
            # Example: default via 192.168.1.1 dev eth0 ...
            default_match = re.search(r'default via ([\d\.]+) dev', output)
            if default_match:
                self.gateway = default_match.group(1)
                
                # Assume /24 for the gateway's subnet for simplicity, or try to find the src line
                # Example: 192.168.1.0/24 dev eth0 ...
                # Let's construct the subnet from the gateway IP
                ip_parts = self.gateway.split('.')
                self.subnet = f"{ip_parts[0]}.{ip_parts[1]}.{ip_parts[2]}.0/24"
                return True
        except Exception as e:
            logger.error(f"Failed to detect gateway: {e}")
        
        # Fallback
        self.gateway = "127.0.0.1"
        self.subnet = "127.0.0.1/32"
        return False

    def scan(self):
        if not self.gateway:
            self._get_default_gateway()
            
        nodes = []
        links = []
        self.discovered_devices = [] # clear cache
        
        # Add Gateway Node
        nodes.append({"id": self.gateway, "group": "router", "label": f"Gateway\n{self.gateway}"})
        
        # Check if nmap is available
        if not shutil.which("nmap"):
            # Mock if nmap missing
            nodes.append({"id": "192.168.1.50", "group": "device", "label": "Mock Device 1"})
            links.append({"source": self.gateway, "target": "192.168.1.50"})
            self.discovered_devices = ["192.168.1.50"]
            return {"nodes": nodes, "links": links}

        try:
            # Run nmap ping scan on subnet
            # -sn: Ping Scan - disable port scan
            command = ["nmap", "-sn", self.subnet]
            process = subprocess.run(command, capture_output=True, text=True)
            output = process.stdout
            
            # Parse Nmap output
            # Nmap scan report for 192.168.1.100
            # Host is up (0.00012s latency).
            # MAC Address: AA:BB:CC:DD:EE:FF (Intel)
            
            current_ip = None
            
            for line in output.split('\n'):
                ip_match = re.search(r'Nmap scan report for .*?([\d\.]+)', line)
                if ip_match:
                    current_ip = ip_match.group(1)
                    if current_ip != self.gateway:
                        nodes.append({"id": current_ip, "group": "device", "label": current_ip})
                        links.append({"source": self.gateway, "target": current_ip})
                        self.discovered_devices.append(current_ip)
                        
                # Try to capture MAC vendor if available (requires sudo usually, but sometimes shows)
                if current_ip and "MAC Address" in line:
                    vendor_match = re.search(r'\((.*?)\)', line)
                    if vendor_match:
                        vendor = vendor_match.group(1)
                        # Update node label
                        for node in nodes:
                            if node['id'] == current_ip:
                                node['label'] += f"\n({vendor})"

        except Exception as e:
            logger.error(f"Scan failed: {e}")
            
        return {"nodes": nodes, "links": links}

scanner = NetworkScanner()
