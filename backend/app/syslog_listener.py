import asyncio
import logging
from typing import Optional
from datetime import datetime
from sqlmodel import Session
from app.database import engine
from app.models import LogEntry, LogSource, SeverityLevel
from app.detection_engine import rule_engine

# Basic UDP Syslog Server
# RFC 5424 / 3164 are complex, we will implement a basic "receive and store"
# This will listen on 0.0.0.0:5514 (High port to avoid root requirement)

logger = logging.getLogger("syslog_listener")

class SyslogProtocol(asyncio.DatagramProtocol):
    def connection_made(self, transport):
        self.transport = transport
        logger.info("Syslog Server: Listening on 0.0.0.0:5514")

    def datagram_received(self, data, addr):
        message = data.decode('utf-8', errors='ignore')
        logger.debug(f"Received syslog from {addr}: {message}")
        
        # Process in background to not block the event loop
        # We need to parse strictly or loosely
        try:
           self.process_log(addr[0], message)
        except Exception as e:
            logger.error(f"Error processing syslog: {e}")

    def process_log(self, source_ip: str, raw_msg: str):
        # Very simple parser - assume the raw message is the content
        # Real parsing would extract PRI, Header, Msg
        
        # Create LogEntry
        # We use a new session per log or batch? 
        # For high volume, batching is better. For now, single insert.
        with Session(engine) as session:
            log_entry = LogEntry(
                source=LogSource.SYSLOG,
                timestamp=datetime.utcnow(),
                host=source_ip,
                message=raw_msg,
                raw_content=raw_msg,
                organization_id="default_org", # Defaulting to default_org as Syslog doesn't auth
                processed=False
            )
            session.add(log_entry)
            session.commit()
            session.refresh(log_entry)
            
            # Trigger Real-time Rules
            # Note: synchronous call might block. 
            rule_engine.evaluate(log_entry, session)


async def start_syslog_server():
    loop = asyncio.get_running_loop()
    # 0.0.0.0 allows listening on all interfaces
    # Port 5514
    logging.info("Starting UDP Syslog Server on port 5514...")
    transport, protocol = await loop.create_datagram_endpoint(
        lambda: SyslogProtocol(),
        local_addr=('0.0.0.0', 5514)
    )
    return transport
