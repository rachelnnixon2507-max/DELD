"""AIConversation, DebuggingReport, and LabReport ORM models."""

from __future__ import annotations

import uuid
from datetime import datetime, timezone
from typing import Optional

from sqlalchemy import DateTime, ForeignKey, JSON, String, Text
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Base


def _utcnow() -> datetime:
    return datetime.now(timezone.utc)


def _uuid() -> str:
    return str(uuid.uuid4())


class AIConversation(Base):
    __tablename__ = "ai_conversations"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    user_id: Mapped[str] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True, nullable=False)
    physical_session_id: Mapped[Optional[str]] = mapped_column(ForeignKey("physical_sessions.id"), nullable=True)
    circuit_id: Mapped[Optional[str]] = mapped_column(ForeignKey("circuits.id"), nullable=True)
    learning_mode: Mapped[str] = mapped_column(String(32), default="engineering", nullable=False)
    messages_json: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow, onupdate=_utcnow)


class DebuggingReport(Base):
    __tablename__ = "debugging_reports"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    physical_session_id: Mapped[Optional[str]] = mapped_column(ForeignKey("physical_sessions.id"), nullable=True)
    circuit_version_id: Mapped[Optional[str]] = mapped_column(ForeignKey("circuit_versions.id"), nullable=True)
    confirmed_issues_json: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    likely_issues_json: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    unverified_possibilities_json: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    explanation: Mapped[str] = mapped_column(Text, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow)


class LabReport(Base):
    __tablename__ = "lab_reports"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    user_id: Mapped[str] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True, nullable=False)
    experiment_id: Mapped[str] = mapped_column(ForeignKey("experiments.id"), nullable=False)
    physical_session_id: Mapped[Optional[str]] = mapped_column(ForeignKey("physical_sessions.id"), nullable=True)
    title: Mapped[str] = mapped_column(String(200), nullable=False)
    aim: Mapped[str] = mapped_column(Text, nullable=False)
    components_json: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    pin_connections_json: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    simulated_truth_table_json: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    measured_observations_json: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    conclusion: Mapped[str] = mapped_column(Text, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow)
