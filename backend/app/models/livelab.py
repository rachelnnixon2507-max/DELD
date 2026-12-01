"""TrainerKitProfile, Experiment, PhysicalSession, CameraObservation, ProbeDevice, and ProbeMeasurement ORM models."""

from __future__ import annotations

import uuid
from datetime import datetime, timezone
from typing import List, Optional

from sqlalchemy import Boolean, DateTime, Float, ForeignKey, Integer, JSON, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base


def _utcnow() -> datetime:
    return datetime.now(timezone.utc)


def _uuid() -> str:
    return str(uuid.uuid4())


class TrainerKitProfile(Base):
    __tablename__ = "trainer_kit_profiles"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    slug: Mapped[str] = mapped_column(String(64), unique=True, nullable=False)
    name: Mapped[str] = mapped_column(String(120), nullable=False)
    manufacturer: Mapped[str] = mapped_column(String(120), nullable=False)
    supply_voltage_v: Mapped[float] = mapped_column(Float, default=5.0, nullable=False)
    switch_count: Mapped[int] = mapped_column(Integer, default=8, nullable=False)
    led_count: Mapped[int] = mapped_column(Integer, default=8, nullable=False)
    breadboard_tie_points: Mapped[int] = mapped_column(Integer, default=830, nullable=False)
    layout_metadata_json: Mapped[dict] = mapped_column(JSON, default=dict, nullable=False)


class Experiment(Base):
    __tablename__ = "experiments"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    slug: Mapped[str] = mapped_column(String(64), unique=True, index=True, nullable=False)
    title: Mapped[str] = mapped_column(String(180), nullable=False)
    category: Mapped[str] = mapped_column(String(64), nullable=False)
    difficulty: Mapped[str] = mapped_column(String(32), nullable=False)
    target_mode: Mapped[str] = mapped_column(String(32), default="both", nullable=False)
    aim: Mapped[str] = mapped_column(Text, nullable=False)
    components_json: Mapped[list] = mapped_column(JSON, nullable=False)
    procedure_json: Mapped[list] = mapped_column(JSON, nullable=False)
    expected_truth_table_json: Mapped[list] = mapped_column(JSON, nullable=False)
    starter_circuit_json: Mapped[dict] = mapped_column(JSON, nullable=False)
    junior_notes: Mapped[str] = mapped_column(Text, nullable=False)
    engineering_notes: Mapped[str] = mapped_column(Text, nullable=False)


class ProbeDevice(Base):
    __tablename__ = "probe_devices"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    serial_number: Mapped[str] = mapped_column(String(64), unique=True, nullable=False)
    hardware_model: Mapped[str] = mapped_column(String(64), default="RP2040-SmartProbe-v1", nullable=False)
    firmware_version: Mapped[str] = mapped_column(String(32), default="1.0.0", nullable=False)
    protocol_version: Mapped[str] = mapped_column(String(16), default="1.0", nullable=False)
    channel_count: Mapped[int] = mapped_column(Integer, default=4, nullable=False)
    is_demo_device: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    last_seen_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow)


class PhysicalSession(Base):
    __tablename__ = "physical_sessions"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    user_id: Mapped[str] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True, nullable=False)
    experiment_id: Mapped[str] = mapped_column(ForeignKey("experiments.id"), nullable=False)
    trainer_kit_id: Mapped[str] = mapped_column(ForeignKey("trainer_kit_profiles.id"), nullable=False)
    probe_device_id: Mapped[Optional[str]] = mapped_column(ForeignKey("probe_devices.id"), nullable=True)
    mode: Mapped[str] = mapped_column(String(32), default="demo_mode", nullable=False)  # hardware_connected | demo_mode
    status: Mapped[str] = mapped_column(String(32), default="in_progress", nullable=False)
    confirmed_connections_json: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    twin_comparison_json: Mapped[dict] = mapped_column(JSON, default=dict, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow)

    camera_observations: Mapped[List["CameraObservation"]] = relationship(
        back_populates="physical_session", cascade="all, delete-orphan"
    )
    probe_measurements: Mapped[List["ProbeMeasurement"]] = relationship(
        back_populates="physical_session", cascade="all, delete-orphan"
    )


class CameraObservation(Base):
    __tablename__ = "camera_observations"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    physical_session_id: Mapped[str] = mapped_column(
        ForeignKey("physical_sessions.id", ondelete="CASCADE"), index=True, nullable=False
    )
    image_path: Mapped[str] = mapped_column(String(255), nullable=False)
    detected_ic_part: Mapped[Optional[str]] = mapped_column(String(64), nullable=True)
    orientation_status: Mapped[str] = mapped_column(String(32), default="unverified", nullable=False)
    visible_regions_json: Mapped[dict] = mapped_column(JSON, default=dict, nullable=False)
    uncertain_connections_json: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    is_demo_observation: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    observed_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow)

    physical_session: Mapped["PhysicalSession"] = relationship(back_populates="camera_observations")


class ProbeMeasurement(Base):
    __tablename__ = "probe_measurements"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    physical_session_id: Mapped[str] = mapped_column(
        ForeignKey("physical_sessions.id", ondelete="CASCADE"), index=True, nullable=False
    )
    channel: Mapped[int] = mapped_column(Integer, nullable=False)
    target_node: Mapped[str] = mapped_column(String(64), nullable=False)
    voltage_v: Mapped[float] = mapped_column(Float, nullable=False)
    logic_state: Mapped[str] = mapped_column(String(8), nullable=False)  # HIGH | LOW | FLOAT | INVALID
    is_valid: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    is_demo_measurement: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    packet_protocol_version: Mapped[str] = mapped_column(String(16), default="1.0", nullable=False)
    measured_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow)

    physical_session: Mapped["PhysicalSession"] = relationship(back_populates="probe_measurements")
