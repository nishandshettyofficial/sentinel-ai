from typing import List, Dict, Any, Optional, Union
from datetime import datetime
from pydantic import BaseModel, ConfigDict, Field
from backend.app.schemas.dashboard import AlertItem, SeverityCount

class IncidentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    title: str
    severity: str
    status: str
    assigned_analyst: str
    created_at: datetime
    updated_at: Optional[datetime] = None
    summary: Optional[str] = None
    findings: Optional[str] = None
    remediation_steps: Optional[List[Union[str, Dict[str, Any]]]] = Field(default_factory=list)
    associated_alert_ids: Optional[List[int]] = Field(default_factory=list)
    associated_alerts: Optional[List[AlertItem]] = Field(default_factory=list)

class PaginatedIncidentsResponse(BaseModel):
    total: int
    page: int
    limit: int
    total_pages: int
    items: List[IncidentResponse]

class IncidentSummaryResponse(BaseModel):
    total: int
    open: int
    investigating: int
    contained: int
    resolved: int
    closed: int
    severity_counts: SeverityCount

class IncidentCreateRequest(BaseModel):
    title: str = Field(..., min_length=1, max_length=200)
    severity: str = Field(default="MEDIUM")
    status: str = Field(default="OPEN")
    assigned_analyst: Optional[str] = Field(default="Security Lead", max_length=100)
    summary: Optional[str] = None
    findings: Optional[str] = None
    remediation_steps: Optional[List[Union[str, Dict[str, Any]]]] = Field(default_factory=list)
    associated_alert_ids: Optional[List[int]] = Field(default_factory=list)

class PromoteAlertRequest(BaseModel):
    alert_id: int
    title: Optional[str] = Field(default=None, max_length=200)
    assigned_analyst: Optional[str] = Field(default="Security Lead", max_length=100)
    severity_override: Optional[str] = None
    summary_override: Optional[str] = None
    findings: Optional[str] = None
    remediation_steps: Optional[List[Union[str, Dict[str, Any]]]] = None

class IncidentUpdateRequest(BaseModel):
    title: Optional[str] = Field(default=None, min_length=1, max_length=200)
    severity: Optional[str] = None
    status: Optional[str] = None
    assigned_analyst: Optional[str] = Field(default=None, max_length=100)
    summary: Optional[str] = None
    findings: Optional[str] = None
    remediation_steps: Optional[List[Union[str, Dict[str, Any]]]] = None
    associated_alert_ids: Optional[List[int]] = None
