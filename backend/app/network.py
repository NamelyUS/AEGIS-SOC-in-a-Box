import random
import asyncio
from datetime import datetime
from app.models import NetworkFlow, Protocol, LogEntry, SeverityLevel, LogSource
from app.database import engine
from sqlmodel import Session

class TrafficGenerator:
    def __init__(self):
        self.running = False
        # Simulating some internal assets and external threats
        # Default to a safe mock IP until scanner runs or mock mode is confirmed.
        self.internal_ips = ["192.168.1.50"]
        self.external_ips = [f"203.0.113.{i}" for i in range(1, 20)] + \
                            [f"198.51.100.{i}" for i in range(1, 10)] # Attackers
        self.user_agents = [
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36",
            "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/14.0.3 Safari/605.1.15",
            "curl/7.68.0",
            "python-requests/2.25.1"
        ]
        
    async def start(self):
        self.running = True
        print("Starting Network Traffic Simulation...")
        from app.network_scanner import scanner
        
        while self.running:
            # Sync with real network layout if available
            real_hosts = scanner.get_discovered_hosts()
            if real_hosts:
                # Use real hosts, plus keep a few simulated for volume if needed, or just switch entirely.
                # Let's switch to purely real hosts + gateway for realism, maybe add the gateway.
                self.internal_ips = real_hosts
                if scanner.gateway and scanner.gateway not in self.internal_ips:
                    self.internal_ips.append(scanner.gateway)
            
            await self._generate_batch()
            await asyncio.sleep(2) # Generate every 2 seconds

    async def _generate_batch(self):
        # Lazy import to avoid any potential circular init issues
        from app.detection import engine_instance
        from app.ml import traffic_analyzer
        
        flows = []
        logs = []
        # Generate 5-15 flows per batch
        for _ in range(random.randint(5, 15)):
            if random.random() < 0.8:
                # Normal Traffic (Internal -> External HTTP/DNS)
                src = random.choice(self.internal_ips)
                dst = random.choice(self.external_ips)
                proto = random.choice([Protocol.HTTPS, Protocol.DNS, Protocol.HTTP])
                dst_port = 443 if proto == Protocol.HTTPS else (53 if proto == Protocol.DNS else 80)
                src_port = random.randint(10000, 60000)
                bytes_tx = random.randint(100, 5000)
                is_suspicious = False
                message = f"Connection to {dst}:{dst_port} established. Bytes: {bytes_tx}"
            else:
                # Suspicious / Attack Traffic (External -> Internal SSH/Scanning)
                src = random.choice(self.external_ips)
                dst = random.choice(self.internal_ips)
                proto = random.choice([Protocol.SSH, Protocol.TCP])
                dst_port = 22 if proto == Protocol.SSH else random.choice([80, 443, 3389, 445])
                src_port = random.randint(10000, 60000)
                bytes_tx = random.randint(60, 2000)
                is_suspicious = True if proto == Protocol.SSH or dst_port == 445 else False
                
                # Make message trigger detection rules
                if is_suspicious:
                    if proto == Protocol.SSH:
                        message = f"SSH authentication failure from {src} to {dst}. User: root. failed password"
                    else:
                        message = f"Inbound connection from unknown host {src} to port {dst_port}. Suspicious activity detected."
                else:
                    message = f"Inbound connection from unknown host {src} to port {dst_port}."

            # Create Flow Record
            flows.append(NetworkFlow(
                timestamp=datetime.utcnow(),
                src_ip=src,
                dst_ip=dst,
                src_port=src_port,
                dst_port=dst_port,
                protocol=proto,
                bytes_transferred=bytes_tx,
                packets=random.randint(1, 50),
                is_suspicious=is_suspicious
            ))
            
            # Create Corresponding Log Entry (for Drill-Down)
            logs.append(LogEntry(
                timestamp=datetime.utcnow(),
                host=src, # Source IP as "Host" for filtering
                source=LogSource.NETWORK_TRAFFIC,
                message=f"{proto} {message} User-Agent: {random.choice(self.user_agents)}",
                severity=SeverityLevel.HIGH if is_suspicious else SeverityLevel.INFO,
                raw_content=f"flow_id=auto {src} -> {dst}" # Populate raw_content as it's required
            ))
            
        with Session(engine) as session:
            for f in flows:
                session.add(f)
                # Run ML Analysis inline
                try:
                    traffic_analyzer.analyze_and_create_incident(f, session)
                except Exception as e:
                    print(f"ML Analysis Error: {e}")

            for l in logs:
                session.add(l)
                # Run Rule Detection inline
                try:
                    incidents = engine_instance.analyze(l, session)
                    for inc in incidents:
                        session.add(inc)
                except Exception as e:
                    print(f"Detection Error in TrafficGen: {e}")

            session.commit()

traffic_generator = TrafficGenerator()
