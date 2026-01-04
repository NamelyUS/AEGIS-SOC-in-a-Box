import re
import json
from typing import Dict, Any, Optional
from datetime import datetime

def parse_syslog(line: str) -> Dict[str, Any]:
    """
    Parse standard syslog format:
    Jan 12 12:34:56 host process[pid]: message
    """
    # Very basic regex for demonstration
    # <PRI>Timestamp Hostname AppName[PID]: Message
    # Or standard: MMM DD HH:MM:SS Hostname App[PID]: Message
    syslog_pattern = re.compile(r'^(\w{3}\s+\d+\s\d{2}:\d{2}:\d{2})\s+(\S+)\s+(\w+)(?:\[(\d+)\])?:\s+(.*)$')
    match = syslog_pattern.match(line)
    if match:
        timestamp_str, host, process, pid, message = match.groups()
        # Convert timestamp (assuming current year as syslog often omits it)
        # This is simplified.
        return {
            "timestamp_str": timestamp_str,
            "host": host,
            "process_name": process,
            "pid": pid,
            "message": message,
            "raw_content": line
        }
    return {"message": line, "raw_content": line, "host": "unknown", "source": "SYSLOG"}

def parse_json(line: str) -> Dict[str, Any]:
    try:
        return json.loads(line)
    except json.JSONDecodeError:
        return {}
