"""
DevPilot Edge Agent (Lightweight Developer Machine & CI Environment Telemetry Agent)
Monitors build health, analysis job status, and triggers status alerts.
"""
import time
import requests
import json
import os

DEVPILOT_API_URL = os.getenv("DEVPILOT_API_URL", "http://localhost:8080/api")
PROJECT_ID = os.getenv("DEVPILOT_PROJECT_ID", "1")

class DevPilotEdgeAgent:
    def __init__(self, api_url: str, project_id: str):
        self.api_url = api_url
        self.project_id = project_id

    def poll_health(self):
        try:
            url = f"{self.api_url}/projects/{self.project_id}/health"
            res = requests.get(url, timeout=5)
            if res.status_code == 200:
                data = res.json()
                score = data.get("overall_score", 0)
                status = "HEALTHY" if score >= 80 else ("WARNING" if score >= 50 else "CRITICAL")
                print(f"[DevPilot Edge Agent] Project {self.project_id} Status: {status} (Score: {score}/100)")
                return status, score
        except Exception as e:
            print(f"[DevPilot Edge Agent] Telemetry poll failed: {e}")
        return "UNKNOWN", 0

    def run_loop(self, interval_seconds: int = 30):
        print(f"[DevPilot Edge Agent] Starting telemetry monitoring for project {self.project_id}...")
        while True:
            self.poll_health()
            time.sleep(interval_seconds)

if __name__ == "__main__":
    agent = DevPilotEdgeAgent(DEVPILOT_API_URL, PROJECT_ID)
    agent.poll_health()
