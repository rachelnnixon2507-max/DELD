# CircuitMind AI — LiveLab

**Build Physically. See Digitally. Debug Intelligently.**

CircuitMind AI is a hybrid electronics education platform combining a deterministic digital logic virtual breadboard, a physical IC trainer-kit inspection workspace (**CircuitMind LiveLab**), a protected RP2040-class smart digital logic probe protocol, and an evidence-aware AI debugging engine.

## Repository Architecture

```text
.
├── backend/                  # FastAPI + SQLAlchemy + Deterministic Logic Simulator
│   ├── app/
│   │   ├── api/routes/       # Documented REST API endpoints
│   │   ├── core/             # Config & JWT/password security
│   │   ├── data/             # Verified 74xx IC datasheets & curriculum experiments
│   │   ├── db/               # SQLAlchemy base & async/sync sessions
│   │   ├── models/           # 19 versioned PostgreSQL ORM models
│   │   ├── schemas/          # Pydantic v2 validation schemas
│   │   ├── services/         # AI Generator, AI Debugger, Physical-to-Digital Twin
│   │   └── simulation/       # Pure-Python deterministic digital logic & breadboard engine
│   └── tests/                # Simulation & circuit validation test suite
├── frontend/                 # React + TypeScript + Vite + Tailwind CSS
│   └── src/
│       ├── components/       # Reusable UI primitives, Navigation, Breadboard SVG
│       ├── context/          # App state, Junior/Engineering mode, Undo/Redo
│       ├── data/             # Verified IC pinouts & experiments
│       ├── lib/              # Client-side deterministic simulator & API client
│       ├── pages/            # All 10 platform screens
│       └── types/            # Strict TypeScript definitions
└── hardware/                 # Smart Probe RP2040-class protocol & Python USB Device Bridge
    └── bridge/
```

## Quick Start

### 1. Run Simulation & Validation Tests (Zero external dependencies required)

```bash
cd backend
python3 -m unittest discover -s tests -v
```

### 2. Backend (FastAPI + PostgreSQL)

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
cp ../.env.example ../.env
uvicorn app.main:app --reload --port 8000
```

Interactive OpenAPI docs will be available at `http://localhost:8000/docs`.

### 3. Frontend (React + Vite + TypeScript)

```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173`.

### 4. Smart Digital Probe Bridge (Hardware or Explicit Demo Mode)

```bash
cd hardware/bridge
python3 device_bridge.py --demo
```

> **Safety & Evidence Policy:** Physical camera inspection and smart probe readings are never fabricated. When physical hardware is disconnected, CircuitMind LiveLab explicitly displays **Demo Mode**. AI debugging strictly separates **Confirmed**, **Likely**, and **Unverified** possibilities based on verified evidence.
