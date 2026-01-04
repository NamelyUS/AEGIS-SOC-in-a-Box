from scapy.all import rdpcap, IP, TCP, UDP
from typing import List, Dict
import os

def analyze_pcap(file_path: str, limit: int = 100) -> Dict:
    """
    Parses a PCAP file and returns a summary of packets.
    """
    try:
        packets = rdpcap(file_path)
        summary_data = []
        
        # Analyze only first 'limit' packets to avoid memory issues with large files
        for i, pkt in enumerate(packets[:limit]):
            pkt_info = {
                "id": i + 1,
                "time": float(pkt.time),
                "summary": pkt.summary(),
                "length": len(pkt)
            }
            
            if IP in pkt:
                pkt_info["src"] = pkt[IP].src
                pkt_info["dst"] = pkt[IP].dst
                pkt_info["proto"] = pkt[IP].proto
            
            if TCP in pkt:
                 pkt_info["protocol_name"] = "TCP"
                 pkt_info["sport"] = pkt[TCP].sport
                 pkt_info["dport"] = pkt[TCP].dport
                 # Try to decode payload
                 try:
                     payload = bytes(pkt[TCP].payload)
                     pkt_info["payload_hex"] = payload.hex()[:100] # Truncate
                     pkt_info["payload_ascii"] = payload.decode('utf-8', errors='ignore')[:100]
                 except:
                     pass

            elif UDP in pkt:
                 pkt_info["protocol_name"] = "UDP"
                 pkt_info["sport"] = pkt[UDP].sport
                 pkt_info["dport"] = pkt[UDP].dport
            
            summary_data.append(pkt_info)
            
        return {
            "packet_count": len(packets),
            "packets": summary_data
        }
    except Exception as e:
        return {"error": str(e)}
