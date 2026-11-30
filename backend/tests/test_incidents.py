import pytest
from fastapi.testclient import TestClient
from backend.app.main import app
from backend.app.core.database import SessionLocal, engine, Base
from backend.app.models.incident import SecurityIncident
from backend.app.models.alert import SecurityAlert

@pytest.fixture(scope="module", autouse=True)
def setup_database():
    Base.metadata.create_all(bind=engine)

@pytest.fixture(scope="module")
def client():
    with TestClient(app) as c:
        yield c

@pytest.fixture
def db_session():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

# ============================================================================
# 1. Query & Summary Endpoints
# ============================================================================

def test_get_incidents_list(client):
    response = client.get("/api/v1/incidents")
    assert response.status_code == 200
    data = response.json()
    assert "total" in data
    assert "page" in data
    assert "limit" in data
    assert "total_pages" in data
    assert "items" in data
    assert isinstance(data["items"], list)
    if len(data["items"]) > 0:
        item = data["items"][0]
        assert "id" in item
        assert "title" in item
        assert "severity" in item
        assert "status" in item
        assert "assigned_analyst" in item
        assert "remediation_steps" in item

def test_get_incidents_summary(client):
    response = client.get("/api/v1/incidents/summary")
    assert response.status_code == 200
    data = response.json()
    assert "total" in data
    assert "open" in data
    assert "investigating" in data
    assert "contained" in data
    assert "resolved" in data
    assert "closed" in data
    assert "severity_counts" in data
    assert "critical" in data["severity_counts"]
    assert "high" in data["severity_counts"]
    assert "medium" in data["severity_counts"]
    assert "low" in data["severity_counts"]
    assert data["total"] >= 0

def test_get_incidents_filtering_and_search(client, db_session):
    # Create test incidents for filtering
    inc1 = SecurityIncident(
        title="Unique Filterable Ransomware Outbreak",
        severity="CRITICAL",
        status="OPEN",
        assigned_analyst="Alpha Lead",
        summary="Cryptolocker variant observed on share drive"
    )
    inc2 = SecurityIncident(
        title="Secondary Network Scan Investigation",
        severity="LOW",
        status="CLOSED",
        assigned_analyst="Beta Analyst",
        summary="Routine port scan from lab network"
    )
    db_session.add_all([inc1, inc2])
    db_session.commit()

    # Filter by severity
    res_crit = client.get("/api/v1/incidents?severity=CRITICAL")
    assert res_crit.status_code == 200
    items_crit = res_crit.json()["items"]
    assert any(i["id"] == inc1.id for i in items_crit)
    assert all(i["severity"] == "CRITICAL" for i in items_crit)

    # Filter by status
    res_open = client.get("/api/v1/incidents?status=OPEN")
    assert res_open.status_code == 200
    items_open = res_open.json()["items"]
    assert any(i["id"] == inc1.id for i in items_open)
    assert all(i["status"] == "OPEN" for i in items_open)

    # Free-text search
    res_search = client.get("/api/v1/incidents?search=Cryptolocker")
    assert res_search.status_code == 200
    items_search = res_search.json()["items"]
    assert len(items_search) >= 1
    assert items_search[0]["id"] == inc1.id

    # Cleanup
    db_session.delete(inc1)
    db_session.delete(inc2)
    db_session.commit()

# ============================================================================
# 2. CRUD Operations
# ============================================================================

def test_create_incident_success(client):
    payload = {
        "title": "Unauthorized S3 Data Exfiltration Alert",
        "severity": "HIGH",
        "status": "OPEN",
        "assigned_analyst": "Sarah Lead",
        "summary": "Large volume outbound transfer to untrusted cloud bucket.",
        "findings": "API keys compromised via exposed CI/CD pipeline artifact.",
        "remediation_steps": [
            {"text": "Revoke AWS IAM keys", "completed": True},
            {"text": "Block destination bucket domain", "completed": False}
        ],
        "associated_alert_ids": [101, 102]
    }
    response = client.post("/api/v1/incidents", json=payload)
    assert response.status_code == 201
    data = response.json()
    assert data["title"] == payload["title"]
    assert data["severity"] == "HIGH"
    assert data["status"] == "OPEN"
    assert data["assigned_analyst"] == "Sarah Lead"
    assert len(data["remediation_steps"]) == 2
    assert data["associated_alert_ids"] == [101, 102]

    # Verify retrieval
    incident_id = data["id"]
    get_res = client.get(f"/api/v1/incidents/{incident_id}")
    assert get_res.status_code == 200
    assert get_res.json()["id"] == incident_id

    # Clean up
    del_res = client.delete(f"/api/v1/incidents/{incident_id}")
    assert del_res.status_code == 200

def test_create_incident_validation_errors(client):
    # Invalid severity
    bad_sev = {
        "title": "Test Title",
        "severity": "SUPER_CRITICAL"
    }
    res = client.post("/api/v1/incidents", json=bad_sev)
    assert res.status_code == 400
    assert res.json()["error"]["code"] == "INVALID_SEVERITY"

    # Invalid status
    bad_stat = {
        "title": "Test Title",
        "status": "NOT_A_STATUS"
    }
    res2 = client.post("/api/v1/incidents", json=bad_stat)
    assert res2.status_code == 400
    assert res2.json()["error"]["code"] == "INVALID_STATUS"

    # Missing required title
    missing_title = {"severity": "HIGH"}
    res3 = client.post("/api/v1/incidents", json=missing_title)
    assert res3.status_code == 422
    assert res3.json()["error"]["code"] == "VALIDATION_ERROR"

def test_get_incident_not_found(client):
    response = client.get("/api/v1/incidents/9999999")
    assert response.status_code == 404
    assert response.json()["error"]["code"] == "INCIDENT_NOT_FOUND"

def test_patch_incident(client):
    # Create incident first
    create_res = client.post("/api/v1/incidents", json={
        "title": "Patch Lifecycle Incident",
        "severity": "MEDIUM",
        "status": "OPEN",
        "remediation_steps": [{"text": "Investigate source IP", "completed": False}]
    })
    incident_id = create_res.json()["id"]

    # Patch status to CONTAINED, update severity and findings
    patch_res = client.patch(f"/api/v1/incidents/{incident_id}", json={
        "status": "CONTAINED",
        "severity": "HIGH",
        "findings": "Perimeter rule confirmed; source IP isolated.",
        "remediation_steps": [{"text": "Investigate source IP", "completed": True}]
    })
    assert patch_res.status_code == 200
    data = patch_res.json()
    assert data["status"] == "CONTAINED"
    assert data["severity"] == "HIGH"
    assert data["findings"] == "Perimeter rule confirmed; source IP isolated."
    assert data["remediation_steps"][0]["completed"] is True

    # Bad severity in PATCH
    bad_patch = client.patch(f"/api/v1/incidents/{incident_id}", json={"severity": "INVALID_SEV"})
    assert bad_patch.status_code == 400
    assert bad_patch.json()["error"]["code"] == "INVALID_SEVERITY"

    # Bad status in PATCH
    bad_patch_stat = client.patch(f"/api/v1/incidents/{incident_id}", json={"status": "INVALID_STAT"})
    assert bad_patch_stat.status_code == 400
    assert bad_patch_stat.json()["error"]["code"] == "INVALID_STATUS"

    # Clean up
    client.delete(f"/api/v1/incidents/{incident_id}")

def test_delete_incident_and_not_found(client):
    create_res = client.post("/api/v1/incidents", json={
        "title": "Incident to be deleted",
        "severity": "LOW"
    })
    incident_id = create_res.json()["id"]

    del_res = client.delete(f"/api/v1/incidents/{incident_id}")
    assert del_res.status_code == 200
    assert del_res.json()["id"] == incident_id

    # Verify 404 after deletion
    get_res = client.get(f"/api/v1/incidents/{incident_id}")
    assert get_res.status_code == 404
    assert get_res.json()["error"]["code"] == "INCIDENT_NOT_FOUND"

    # Delete non-existent ID
    del_nonexistent = client.delete(f"/api/v1/incidents/{incident_id}")
    assert del_nonexistent.status_code == 404
    assert del_nonexistent.json()["error"]["code"] == "INCIDENT_NOT_FOUND"

# ============================================================================
# 3. Alert Promotion Endpoint
# ============================================================================

def test_promote_alert_to_incident(client, db_session):
    # 1. Create a security alert in DB
    alert = SecurityAlert(
        title="Malicious C2 Beaconing from Workstation",
        description="High frequency outbound beacons towards 194.26.29.112 detected.",
        severity="HIGH",
        status="NEW",
        rule_name="RULE_NETWORK_C2_BEACON",
        source_ip="192.168.1.55",
        target_user="alice.dev"
    )
    db_session.add(alert)
    db_session.commit()
    db_session.refresh(alert)
    alert_id = alert.id

    # 2. Promote alert
    promote_res = client.post("/api/v1/incidents/promote-alert", json={
        "alert_id": alert_id,
        "assigned_analyst": "SOC Lead Analyst"
    })
    assert promote_res.status_code == 201
    inc_data = promote_res.json()
    assert inc_data["severity"] == "HIGH"
    assert alert_id in inc_data["associated_alert_ids"]
    assert len(inc_data["associated_alerts"]) >= 1
    assert inc_data["associated_alerts"][0]["id"] == alert_id
    assert inc_data["assigned_analyst"] == "SOC Lead Analyst"
    assert len(inc_data["remediation_steps"]) >= 1

    # 3. Verify alert status transitioned to INVESTIGATING
    db_session.refresh(alert)
    assert alert.status == "INVESTIGATING"

    # Clean up incident and alert
    client.delete(f"/api/v1/incidents/{inc_data['id']}")
    db_session.delete(alert)
    db_session.commit()

def test_promote_alert_with_custom_overrides(client, db_session):
    alert = SecurityAlert(
        title="Suspicious Login Activity",
        description="Generic login failure",
        severity="MEDIUM",
        status="NEW",
        rule_name="RULE_AUTH_ANOMALY",
        source_ip="203.0.113.10",
        target_user="charlie"
    )
    db_session.add(alert)
    db_session.commit()
    db_session.refresh(alert)

    promote_res = client.post("/api/v1/incidents/promote-alert", json={
        "alert_id": alert.id,
        "title": "INC-OVERRIDE: Escalated Credential Stuffing",
        "severity_override": "CRITICAL",
        "summary_override": "Confirmed active credential brute force attack across multiple systems.",
        "findings": "Target user charlie compromised credentials.",
        "remediation_steps": [
            {"text": "Reset Charlie LDAP credentials", "completed": False}
        ]
    })
    assert promote_res.status_code == 201
    inc_data = promote_res.json()
    assert inc_data["title"] == "INC-OVERRIDE: Escalated Credential Stuffing"
    assert inc_data["severity"] == "CRITICAL"
    assert inc_data["summary"] == "Confirmed active credential brute force attack across multiple systems."
    assert inc_data["findings"] == "Target user charlie compromised credentials."
    assert len(inc_data["remediation_steps"]) == 1
    assert inc_data["remediation_steps"][0]["text"] == "Reset Charlie LDAP credentials"

    client.delete(f"/api/v1/incidents/{inc_data['id']}")
    db_session.delete(alert)
    db_session.commit()

def test_promote_nonexistent_alert_returns_404(client):
    res = client.post("/api/v1/incidents/promote-alert", json={"alert_id": 888888})
    assert res.status_code == 404
    assert res.json()["error"]["code"] == "ALERT_NOT_FOUND"

def test_promote_alert_invalid_severity_override(client, db_session):
    alert = SecurityAlert(
        title="Test Alert",
        description="Desc",
        severity="LOW",
        status="NEW",
        rule_name="TEST_RULE"
    )
    db_session.add(alert)
    db_session.commit()
    db_session.refresh(alert)

    res = client.post("/api/v1/incidents/promote-alert", json={
        "alert_id": alert.id,
        "severity_override": "EXTREME"
    })
    assert res.status_code == 400
    assert res.json()["error"]["code"] == "INVALID_SEVERITY"

    db_session.delete(alert)
    db_session.commit()
