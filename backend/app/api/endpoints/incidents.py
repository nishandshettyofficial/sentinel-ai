import datetime
from typing import Optional, List
from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.orm import Session
from sqlalchemy import or_
from backend.app.core.database import get_db
from backend.app.core.errors import SentinelException
from backend.app.models.incident import SecurityIncident
from backend.app.models.alert import SecurityAlert
from backend.app.schemas.dashboard import AlertItem, SeverityCount
from backend.app.schemas.incident import (
    IncidentResponse,
    PaginatedIncidentsResponse,
    IncidentSummaryResponse,
    IncidentCreateRequest,
    PromoteAlertRequest,
    IncidentUpdateRequest
)

router = APIRouter()

VALID_SEVERITIES = {"CRITICAL", "HIGH", "MEDIUM", "LOW"}
VALID_STATUSES = {"OPEN", "INVESTIGATING", "IN_PROGRESS", "CONTAINED", "RESOLVED", "CLOSED"}

def _enrich_incident(incident: SecurityIncident, db: Session) -> IncidentResponse:
    alerts: List[SecurityAlert] = []
    if incident.associated_alert_ids:
        alerts = db.query(SecurityAlert).filter(SecurityAlert.id.in_(incident.associated_alert_ids)).all()

    return IncidentResponse(
        id=incident.id,
        title=incident.title,
        severity=incident.severity,
        status=incident.status,
        assigned_analyst=incident.assigned_analyst,
        created_at=incident.created_at,
        updated_at=incident.updated_at,
        summary=incident.summary,
        findings=incident.findings,
        remediation_steps=incident.remediation_steps or [],
        associated_alert_ids=incident.associated_alert_ids or [],
        associated_alerts=[AlertItem.model_validate(a) for a in alerts]
    )

@router.get("", response_model=PaginatedIncidentsResponse, summary="Query and Filter Security Incidents")
def get_incidents(
    page: int = Query(1, ge=1, description="Page number"),
    limit: int = Query(20, ge=1, le=100, description="Items per page"),
    status: Optional[str] = Query(None, description="Filter by status (OPEN, INVESTIGATING, CONTAINED, RESOLVED, CLOSED)"),
    severity: Optional[str] = Query(None, description="Filter by severity (CRITICAL, HIGH, MEDIUM, LOW)"),
    search: Optional[str] = Query(None, description="Free-text search on title, summary, findings, or analyst"),
    db: Session = Depends(get_db)
):
    query = db.query(SecurityIncident)

    if severity and severity.upper() != "ALL":
        query = query.filter(SecurityIncident.severity == severity.upper())

    if status and status.upper() != "ALL":
        target_status = status.upper()
        if target_status == "INVESTIGATING":
            query = query.filter(SecurityIncident.status.in_(["INVESTIGATING", "IN_PROGRESS"]))
        else:
            query = query.filter(SecurityIncident.status == target_status)

    if search:
        term = f"%{search.strip()}%"
        query = query.filter(
            or_(
                SecurityIncident.title.ilike(term),
                SecurityIncident.summary.ilike(term),
                SecurityIncident.findings.ilike(term),
                SecurityIncident.assigned_analyst.ilike(term)
            )
        )

    total = query.count()
    total_pages = max(1, (total + limit - 1) // limit)
    offset = (page - 1) * limit
    incidents = query.order_by(SecurityIncident.created_at.desc()).offset(offset).limit(limit).all()

    items = [_enrich_incident(inc, db) for inc in incidents]

    return PaginatedIncidentsResponse(
        total=total,
        page=page,
        limit=limit,
        total_pages=total_pages,
        items=items
    )

@router.get("/summary", response_model=IncidentSummaryResponse, summary="Get Incidents High-Level Summary Metrics")
def get_incident_summary(db: Session = Depends(get_db)):
    total = db.query(SecurityIncident).count()
    open_count = db.query(SecurityIncident).filter(SecurityIncident.status == "OPEN").count()
    investigating_count = db.query(SecurityIncident).filter(
        SecurityIncident.status.in_(["INVESTIGATING", "IN_PROGRESS"])
    ).count()
    contained_count = db.query(SecurityIncident).filter(SecurityIncident.status == "CONTAINED").count()
    resolved_count = db.query(SecurityIncident).filter(SecurityIncident.status == "RESOLVED").count()
    closed_count = db.query(SecurityIncident).filter(SecurityIncident.status == "CLOSED").count()

    critical_count = db.query(SecurityIncident).filter(SecurityIncident.severity == "CRITICAL").count()
    high_count = db.query(SecurityIncident).filter(SecurityIncident.severity == "HIGH").count()
    medium_count = db.query(SecurityIncident).filter(SecurityIncident.severity == "MEDIUM").count()
    low_count = db.query(SecurityIncident).filter(SecurityIncident.severity == "LOW").count()

    return IncidentSummaryResponse(
        total=total,
        open=open_count,
        investigating=investigating_count,
        contained=contained_count,
        resolved=resolved_count,
        closed=closed_count,
        severity_counts=SeverityCount(
            critical=critical_count,
            high=high_count,
            medium=medium_count,
            low=low_count
        )
    )

@router.get("/{incident_id}", response_model=IncidentResponse, summary="Get Security Incident by ID")
def get_incident_by_id(incident_id: int, db: Session = Depends(get_db)):
    incident = db.query(SecurityIncident).filter(SecurityIncident.id == incident_id).first()
    if not incident:
        raise SentinelException(
            message=f"Security incident with ID {incident_id} not found.",
            code="INCIDENT_NOT_FOUND",
            status_code=status.HTTP_404_NOT_FOUND
        )
    return _enrich_incident(incident, db)

@router.post("", response_model=IncidentResponse, status_code=status.HTTP_201_CREATED, summary="Create a New Security Incident")
def create_incident(payload: IncidentCreateRequest, db: Session = Depends(get_db)):
    target_severity = payload.severity.upper().strip()
    if target_severity not in VALID_SEVERITIES:
        raise SentinelException(
            message=f"Invalid incident severity '{payload.severity}'. Allowed: {', '.join(sorted(VALID_SEVERITIES))}",
            code="INVALID_SEVERITY",
            status_code=status.HTTP_400_BAD_REQUEST
        )

    target_status = payload.status.upper().strip()
    if target_status not in VALID_STATUSES:
        raise SentinelException(
            message=f"Invalid incident status '{payload.status}'. Allowed: {', '.join(sorted(VALID_STATUSES))}",
            code="INVALID_STATUS",
            status_code=status.HTTP_400_BAD_REQUEST
        )

    now = datetime.datetime.now(datetime.timezone.utc)
    incident = SecurityIncident(
        title=payload.title.strip(),
        severity=target_severity,
        status=target_status,
        assigned_analyst=payload.assigned_analyst.strip() if payload.assigned_analyst else "Security Lead",
        created_at=now,
        updated_at=now,
        summary=payload.summary.strip() if payload.summary else None,
        findings=payload.findings.strip() if payload.findings else None,
        remediation_steps=payload.remediation_steps or [],
        associated_alert_ids=payload.associated_alert_ids or []
    )
    db.add(incident)
    db.commit()
    db.refresh(incident)
    return _enrich_incident(incident, db)

@router.post("/promote-alert", response_model=IncidentResponse, status_code=status.HTTP_201_CREATED, summary="Promote Alert to Incident")
def promote_alert_to_incident(payload: PromoteAlertRequest, db: Session = Depends(get_db)):
    alert = db.query(SecurityAlert).filter(SecurityAlert.id == payload.alert_id).first()
    if not alert:
        raise SentinelException(
            message=f"Security alert with ID {payload.alert_id} not found.",
            code="ALERT_NOT_FOUND",
            status_code=status.HTTP_404_NOT_FOUND
        )

    # Transition alert to INVESTIGATING if it was in NEW status
    if alert.status == "NEW":
        alert.status = "INVESTIGATING"

    severity = alert.severity
    if payload.severity_override:
        target_sev = payload.severity_override.upper().strip()
        if target_sev not in VALID_SEVERITIES:
            raise SentinelException(
                message=f"Invalid severity override '{payload.severity_override}'. Allowed: {', '.join(sorted(VALID_SEVERITIES))}",
                code="INVALID_SEVERITY",
                status_code=status.HTTP_400_BAD_REQUEST
            )
        severity = target_sev

    title = payload.title.strip() if payload.title else f"INC: {alert.title}"
    summary = payload.summary_override.strip() if payload.summary_override else alert.description
    analyst = payload.assigned_analyst.strip() if payload.assigned_analyst else "Security Lead"
    findings = payload.findings.strip() if payload.findings else (
        f"Promoted from Security Alert #{alert.id} ({alert.rule_name}). "
        f"Target User: {alert.target_user or 'N/A'}, Source IP: {alert.source_ip or 'N/A'}."
    )

    remediation_steps = payload.remediation_steps
    if remediation_steps is None:
        remediation_steps = [
            {"text": f"Verify network telemetry for {alert.source_ip or 'affected endpoint'}", "completed": False},
            {"text": f"Contain perimeter impact for {alert.rule_name}", "completed": False},
            {"text": f"Notify account owner ({alert.target_user or 'SOC Team'}) and verify authentication", "completed": False},
            {"text": "Perform post-containment forensic host analysis", "completed": False}
        ]

    now = datetime.datetime.now(datetime.timezone.utc)
    incident = SecurityIncident(
        title=title,
        severity=severity,
        status="OPEN",
        assigned_analyst=analyst,
        created_at=now,
        updated_at=now,
        summary=summary,
        findings=findings,
        remediation_steps=remediation_steps,
        associated_alert_ids=[alert.id]
    )
    db.add(incident)
    db.commit()
    db.refresh(incident)
    return _enrich_incident(incident, db)

@router.patch("/{incident_id}", response_model=IncidentResponse, summary="Update Security Incident Attributes")
def update_incident(
    incident_id: int,
    payload: IncidentUpdateRequest,
    db: Session = Depends(get_db)
):
    incident = db.query(SecurityIncident).filter(SecurityIncident.id == incident_id).first()
    if not incident:
        raise SentinelException(
            message=f"Security incident with ID {incident_id} not found.",
            code="INCIDENT_NOT_FOUND",
            status_code=status.HTTP_404_NOT_FOUND
        )

    if payload.severity is not None:
        target_sev = payload.severity.upper().strip()
        if target_sev not in VALID_SEVERITIES:
            raise SentinelException(
                message=f"Invalid incident severity '{payload.severity}'. Allowed: {', '.join(sorted(VALID_SEVERITIES))}",
                code="INVALID_SEVERITY",
                status_code=status.HTTP_400_BAD_REQUEST
            )
        incident.severity = target_sev

    if payload.status is not None:
        target_stat = payload.status.upper().strip()
        if target_stat not in VALID_STATUSES:
            raise SentinelException(
                message=f"Invalid incident status '{payload.status}'. Allowed: {', '.join(sorted(VALID_STATUSES))}",
                code="INVALID_STATUS",
                status_code=status.HTTP_400_BAD_REQUEST
            )
        incident.status = target_stat

    if payload.title is not None:
        incident.title = payload.title.strip()

    if payload.assigned_analyst is not None:
        incident.assigned_analyst = payload.assigned_analyst.strip()

    if payload.summary is not None:
        incident.summary = payload.summary.strip()

    if payload.findings is not None:
        incident.findings = payload.findings.strip()

    if payload.remediation_steps is not None:
        incident.remediation_steps = payload.remediation_steps

    if payload.associated_alert_ids is not None:
        incident.associated_alert_ids = payload.associated_alert_ids

    incident.updated_at = datetime.datetime.now(datetime.timezone.utc)
    db.commit()
    db.refresh(incident)
    return _enrich_incident(incident, db)

@router.delete("/{incident_id}", summary="Delete Security Incident")
def delete_incident(incident_id: int, db: Session = Depends(get_db)):
    incident = db.query(SecurityIncident).filter(SecurityIncident.id == incident_id).first()
    if not incident:
        raise SentinelException(
            message=f"Security incident with ID {incident_id} not found.",
            code="INCIDENT_NOT_FOUND",
            status_code=status.HTTP_404_NOT_FOUND
        )

    db.delete(incident)
    db.commit()
    return {"message": f"Security incident {incident_id} successfully deleted.", "id": incident_id}
