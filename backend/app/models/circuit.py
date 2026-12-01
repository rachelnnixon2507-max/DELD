"""Project, Circuit, CircuitVersion, Component, ICModel, Connection, and SimulationRun ORM models."""

from __future__ import annotations

import uuid
from datetime import datetime, timezone
from typing import List, Optional

from sqlalchemy import Boolean, DateTime, ForeignKey, Integer, JSON, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base


def _utcnow() -> datetime:
    return datetime.now(timezone.utc)


def _uuid() -> str:
    return str(uuid.uuid4())


class ICModel(Base):
    __tablename__ = "ic_models"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    part_number: Mapped[str] = mapped_column(String(32), index=True, nullable=False)
    variant: Mapped[str] = mapped_column(String(64), unique=True, nullable=False)  # e.g., SN74LS08N
    manufacturer: Mapped[str] = mapped_column(String(80), nullable=False)
    family: Mapped[str] = mapped_column(String(32), nullable=False)  # TTL-LS, CMOS-HC, etc.
    package: Mapped[str] = mapped_column(String(32), nullable=False)  # DIP-14, DIP-16
    pin_count: Mapped[int] = mapped_column(Integer, nullable=False)
    description: Mapped[str] = mapped_column(Text, nullable=False)
    datasheet_reference: Mapped[str] = mapped_column(String(255), nullable=False)
    pin_config_json: Mapped[list] = mapped_column(JSON, nullable=False)
    electrical_specs_json: Mapped[dict] = mapped_column(JSON, nullable=False)
    logic_model_json: Mapped[dict] = mapped_column(JSON, nullable=False)


class Component(Base):
    __tablename__ = "components"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    slug: Mapped[str] = mapped_column(String(64), unique=True, nullable=False)
    name: Mapped[str] = mapped_column(String(120), nullable=False)
    category: Mapped[str] = mapped_column(String(64), nullable=False)  # gate | combinational | ic | io | power
    ic_model_id: Mapped[Optional[str]] = mapped_column(ForeignKey("ic_models.id"), nullable=True)
    default_props_json: Mapped[dict] = mapped_column(JSON, default=dict, nullable=False)


class Project(Base):
    __tablename__ = "projects"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    owner_id: Mapped[str] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True, nullable=False)
    title: Mapped[str] = mapped_column(String(160), nullable=False)
    description: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    learning_mode: Mapped[str] = mapped_column(String(32), default="engineering", nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow, onupdate=_utcnow)

    owner: Mapped["User"] = relationship(back_populates="projects")
    circuits: Mapped[List["Circuit"]] = relationship(back_populates="project", cascade="all, delete-orphan")


class Circuit(Base):
    __tablename__ = "circuits"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    project_id: Mapped[str] = mapped_column(ForeignKey("projects.id", ondelete="CASCADE"), index=True, nullable=False)
    name: Mapped[str] = mapped_column(String(160), nullable=False)
    source: Mapped[str] = mapped_column(String(32), default="manual", nullable=False)  # manual | ai_generated | physical_twin
    current_version_number: Mapped[int] = mapped_column(Integer, default=1, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow, onupdate=_utcnow)

    project: Mapped["Project"] = relationship(back_populates="circuits")
    versions: Mapped[List["CircuitVersion"]] = relationship(
        back_populates="circuit", cascade="all, delete-orphan", order_by="CircuitVersion.version_number"
    )


class CircuitVersion(Base):
    __tablename__ = "circuit_versions"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    circuit_id: Mapped[str] = mapped_column(ForeignKey("circuits.id", ondelete="CASCADE"), index=True, nullable=False)
    version_number: Mapped[int] = mapped_column(Integer, nullable=False)
    commit_message: Mapped[str] = mapped_column(String(255), default="Snapshot", nullable=False)
    graph_json: Mapped[dict] = mapped_column(JSON, nullable=False)
    is_valid: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow)

    circuit: Mapped["Circuit"] = relationship(back_populates="versions")
    connections: Mapped[List["Connection"]] = relationship(back_populates="circuit_version", cascade="all, delete-orphan")
    simulation_runs: Mapped[List["SimulationRun"]] = relationship(
        back_populates="circuit_version", cascade="all, delete-orphan"
    )


class Connection(Base):
    __tablename__ = "connections"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    circuit_version_id: Mapped[str] = mapped_column(
        ForeignKey("circuit_versions.id", ondelete="CASCADE"), index=True, nullable=False
    )
    from_node: Mapped[str] = mapped_column(String(64), nullable=False)
    to_node: Mapped[str] = mapped_column(String(64), nullable=False)
    wire_color: Mapped[str] = mapped_column(String(24), default="#8052FF", nullable=False)
    evidence_source: Mapped[str] = mapped_column(
        String(32), default="virtual", nullable=False
    )  # virtual | camera_observed | student_confirmed
    confidence: Mapped[float] = mapped_column(default=1.0, nullable=False)

    circuit_version: Mapped["CircuitVersion"] = relationship(back_populates="connections")


class SimulationRun(Base):
    __tablename__ = "simulation_runs"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    circuit_version_id: Mapped[str] = mapped_column(
        ForeignKey("circuit_versions.id", ondelete="CASCADE"), index=True, nullable=False
    )
    inputs_json: Mapped[dict] = mapped_column(JSON, nullable=False)
    outputs_json: Mapped[dict] = mapped_column(JSON, nullable=False)
    truth_table_json: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    diagnostics_json: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    passed: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    executed_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow)

    circuit_version: Mapped["CircuitVersion"] = relationship(back_populates="simulation_runs")
