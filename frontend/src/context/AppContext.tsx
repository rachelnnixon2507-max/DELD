import React, { createContext, useContext, useState } from 'react';
import { EXPERIMENTS } from '../data/experiments';
import { generateTruthTable } from '../lib/simulator';
import {
  CircuitGraph,
  ExperimentSpec,
  LabReportRecord,
  LearningMode,
  NotebookEntry,
  SavedCircuitRecord,
  ScreenId,
  StudentUser,
} from '../types/circuit';

interface AppContextValue {
  screen: ScreenId;
  setScreen: (s: ScreenId) => void;
  user: StudentUser | null;
  loginDemo: (mode?: LearningMode) => void;
  loginWithCredentials: (email: string, name: string, mode: LearningMode) => void;
  logout: () => void;
  learningMode: LearningMode;
  setLearningMode: (m: LearningMode) => void;
  activeExperiment: ExperimentSpec;
  setActiveExperiment: (e: ExperimentSpec) => void;
  circuit: CircuitGraph;
  setCircuit: (next: CircuitGraph, recordHistory?: boolean) => void;
  undoCircuit: () => void;
  redoCircuit: () => void;
  canUndo: boolean;
  canRedo: boolean;
  loadExperimentIntoLab: (exp: ExperimentSpec) => void;
  savedCircuits: SavedCircuitRecord[];
  saveCurrentCircuit: (source?: 'manual' | 'ai_generated' | 'physical_twin') => void;
  notebookEntries: NotebookEntry[];
  addNotebookEntry: (entry: NotebookEntry) => void;
  labReports: LabReportRecord[];
  addLabReport: (report: LabReportRecord) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [screen, setScreen] = useState<ScreenId>('landing');
  const [user, setUser] = useState<StudentUser | null>({
    id: 'usr-demo-1',
    email: 'alex.rivera@circuitmind.ai',
    full_name: 'Alex Rivera',
    learning_mode: 'engineering',
    institution: 'CircuitMind Open Engineering Lab',
    semester_or_grade: 'Semester 3 — Digital Logic Design',
  });
  const [learningMode, setLearningModeState] = useState<LearningMode>('engineering');
  const [activeExperiment, setActiveExperiment] = useState<ExperimentSpec>(EXPERIMENTS[0]);

  const initialCircuit: CircuitGraph = JSON.parse(JSON.stringify(EXPERIMENTS[0].starter_circuit));
  const [circuit, setCircuitState] = useState<CircuitGraph>(initialCircuit);
  const [undoStack, setUndoStack] = useState<CircuitGraph[]>([]);
  const [redoStack, setRedoStack] = useState<CircuitGraph[]>([]);

  const [savedCircuits, setSavedCircuits] = useState<SavedCircuitRecord[]>([
    {
      id: 'sav-7408',
      name: EXPERIMENTS[0].starter_circuit.name,
      source: 'manual',
      updated_at: 'Today, 19:20',
      version: 2,
      graph: JSON.parse(JSON.stringify(EXPERIMENTS[0].starter_circuit)),
    },
    {
      id: 'sav-ha',
      name: EXPERIMENTS[3].starter_circuit.name,
      source: 'ai_generated',
      updated_at: 'Yesterday',
      version: 1,
      graph: JSON.parse(JSON.stringify(EXPERIMENTS[3].starter_circuit)),
    },
  ]);

  const [notebookEntries, setNotebookEntries] = useState<NotebookEntry[]>([
    {
      id: 'nb-1',
      experiment_title: EXPERIMENTS[0].title,
      ic_part: '7408',
      created_at: '2026-12-01 18:45',
      circuit_name: EXPERIMENTS[0].starter_circuit.name,
      mode: 'demo_mode',
      probe_readings: [
        { channel: 0, target_node: 'Input A', voltage_v: 4.91, logic_state: 'HIGH', is_valid: true, is_demo_measurement: true },
        { channel: 1, target_node: 'Input B', voltage_v: 4.89, logic_state: 'HIGH', is_valid: true, is_demo_measurement: true },
        { channel: 2, target_node: 'Output Y', voltage_v: 3.65, logic_state: 'HIGH', is_valid: true, is_demo_measurement: true },
      ],
      debug_summary: 'Verified 7408 Gate 1 truth table in Demo Mode; simulated and demo probe outputs align.',
      truth_table: generateTruthTable(EXPERIMENTS[0].starter_circuit),
    },
  ]);

  const [labReports, setLabReports] = useState<LabReportRecord[]>([]);

  const setLearningMode = (m: LearningMode) => {
    setLearningModeState(m);
    setUser((prev) => (prev ? { ...prev, learning_mode: m } : prev));
  };

  const loginDemo = (mode: LearningMode = 'engineering') => {
    setLearningModeState(mode);
    setUser({
      id: 'usr-demo-1',
      email: 'alex.rivera@circuitmind.ai',
      full_name: 'Alex Rivera',
      learning_mode: mode,
      institution: mode === 'junior' ? 'CircuitMind STEM Academy' : 'CircuitMind Engineering Lab',
      semester_or_grade: mode === 'junior' ? 'Grade 9 STEM' : 'Semester 3 — Digital Electronics',
    });
    setScreen('dashboard');
  };

  const loginWithCredentials = (email: string, name: string, mode: LearningMode) => {
    setLearningModeState(mode);
    setUser({
      id: 'usr-1',
      email,
      full_name: name || email.split('@')[0],
      learning_mode: mode,
      institution: 'Independent Lab',
      semester_or_grade: mode === 'junior' ? 'Beginner Track' : 'Engineering Track',
    });
    setScreen('dashboard');
  };

  const logout = () => {
    setUser(null);
    setScreen('auth');
  };

  const setCircuit = (next: CircuitGraph, recordHistory = true) => {
    if (recordHistory) {
      setUndoStack((prev) => [...prev.slice(-24), JSON.parse(JSON.stringify(circuit))]);
      setRedoStack([]);
    }
    setCircuitState(next);
  };

  const undoCircuit = () => {
    if (undoStack.length === 0) return;
    const prev = undoStack[undoStack.length - 1];
    setRedoStack((r) => [...r, JSON.parse(JSON.stringify(circuit))]);
    setUndoStack((u) => u.slice(0, -1));
    setCircuitState(prev);
  };

  const redoCircuit = () => {
    if (redoStack.length === 0) return;
    const next = redoStack[redoStack.length - 1];
    setUndoStack((u) => [...u, JSON.parse(JSON.stringify(circuit))]);
    setRedoStack((r) => r.slice(0, -1));
    setCircuitState(next);
  };

  const loadExperimentIntoLab = (exp: ExperimentSpec) => {
    setActiveExperiment(exp);
    setCircuit(JSON.parse(JSON.stringify(exp.starter_circuit)), true);
    setScreen('virtual-lab');
  };

  const saveCurrentCircuit = (source: 'manual' | 'ai_generated' | 'physical_twin' = 'manual') => {
    const rec: SavedCircuitRecord = {
      id: `sav-${Date.now()}`,
      name: circuit.name,
      source,
      updated_at: 'Just now',
      version: 1,
      graph: JSON.parse(JSON.stringify(circuit)),
    };
    setSavedCircuits((prev) => [rec, ...prev]);
  };

  const addNotebookEntry = (entry: NotebookEntry) => setNotebookEntries((prev) => [entry, ...prev]);
  const addLabReport = (report: LabReportRecord) => setLabReports((prev) => [report, ...prev]);

  return (
    <AppContext.Provider
      value={{
        screen,
        setScreen,
        user,
        loginDemo,
        loginWithCredentials,
        logout,
        learningMode,
        setLearningMode,
        activeExperiment,
        setActiveExperiment,
        circuit,
        setCircuit,
        undoCircuit,
        redoCircuit,
        canUndo: undoStack.length > 0,
        canRedo: redoStack.length > 0,
        loadExperimentIntoLab,
        savedCircuits,
        saveCurrentCircuit,
        notebookEntries,
        addNotebookEntry,
        labReports,
        addLabReport,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
