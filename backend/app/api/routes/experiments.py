"""IC library, trainer kit profiles, and curriculum experiments endpoints."""

from fastapi import APIRouter, HTTPException
from app.data.experiments import EXPERIMENTS, TRAINER_KITS
from app.data.ic_library import get_ic_model, list_ic_models

router = APIRouter(tags=["Library & Experiments"])


@router.get(
    "/ics",
    summary="List verified 74xx IC models",
    description="Returns all verified IC datasheets, pin configurations, electrical specifications, and variant notices.",
)
async def get_all_ics():
    return {"items": list_ic_models()}


@router.get(
    "/ics/{part_number}",
    summary="Get IC datasheet model",
    description="Retrieves exact pin configuration and electrical specifications for a specific 74xx part number.",
)
async def get_ic(part_number: str):
    try:
        return get_ic_model(part_number)
    except KeyError as exc:
        raise HTTPException(status_code=404, detail=str(exc))


@router.get(
    "/trainer-kits",
    summary="List supported physical trainer-kit profiles",
    description="Returns supported college digital IC trainer kits for CircuitMind LiveLab.",
)
async def get_trainer_kits():
    return {"items": TRAINER_KITS}


@router.get(
    "/experiments",
    summary="List curriculum experiments",
    description="Returns structured digital electronics experiments with starter virtual circuits and expected truth tables.",
)
async def get_experiments():
    return {"items": EXPERIMENTS}


@router.get(
    "/experiments/{slug}",
    summary="Get experiment details",
    description="Retrieves a single experiment specification, procedure, Junior/Engineering notes, and starter circuit.",
)
async def get_experiment(slug: str):
    exp = next((e for e in EXPERIMENTS if e["slug"] == slug), None)
    if not exp:
        raise HTTPException(status_code=404, detail=f"Experiment '{slug}' not found.")
    return exp
