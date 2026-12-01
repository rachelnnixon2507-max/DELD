import React, { useMemo, useState } from 'react';
import { ZoomIn, ZoomOut, RotateCcw, Cable, Trash2 } from 'lucide-react';
import { IC_LIBRARY } from '../data/icLibrary';
import { icPinToBreadboardNode } from '../lib/simulator';
import { BreadboardRow, CircuitGraph, LogicLevel, SimulationResult } from '../types/circuit';

interface BreadboardCanvasProps {
  circuit: CircuitGraph;
  simulation: SimulationResult;
  wireColor: string;
  interactionMode: 'select' | 'wire' | 'place_ic' | 'place_switch' | 'place_led';
  pendingIcPart?: string;
  selectedIcId?: string | null;
  onSelectIc?: (icId: string | null) => void;
  onToggleSwitch: (switchId: string) => void;
  onAddWire: (fromNode: string, toNode: string) => void;
  onDeleteWire: (wireId: string) => void;
  onPlaceComponentAt: (col: number, row: BreadboardRow) => void;
}

const COLS = Array.from({ length: 45 }, (_, i) => i + 5);
const TOP_ROWS: BreadboardRow[] = ['j', 'i', 'h', 'g', 'f'];
const BOT_ROWS: BreadboardRow[] = ['e', 'd', 'c', 'b', 'a'];

const COL_PITCH = 24;
const ROW_PITCH = 22;
const BOARD_LEFT = 56;
const RAIL_TOP_Y = 34;
const TOP_STRIP_Y = 92;
const BOT_STRIP_Y = 236;
const RAIL_BOT_Y = 376;

function nodeCoords(node: string): { x: number; y: number } | null {
  if (node === 'rail:top:+5V') return { x: BOARD_LEFT + 6 * COL_PITCH, y: RAIL_TOP_Y };
  if (node === 'rail:top:GND') return { x: BOARD_LEFT + 10 * COL_PITCH, y: RAIL_TOP_Y + 20 };
  if (node === 'rail:bot:+5V') return { x: BOARD_LEFT + 6 * COL_PITCH, y: RAIL_BOT_Y };
  if (node === 'rail:bot:GND') return { x: BOARD_LEFT + 10 * COL_PITCH, y: RAIL_BOT_Y + 20 };
  if (node.startsWith('bb:')) {
    const [, colStr, rowRaw] = node.split(':');
    const col = Number(colStr);
    const row = rowRaw as BreadboardRow;
    const x = BOARD_LEFT + (col - 5) * COL_PITCH;
    const topIdx = TOP_ROWS.indexOf(row);
    if (topIdx >= 0) return { x, y: TOP_STRIP_Y + topIdx * ROW_PITCH };
    const botIdx = BOT_ROWS.indexOf(row);
    if (botIdx >= 0) return { x, y: BOT_STRIP_Y + botIdx * ROW_PITCH };
  }
  return null;
}

function levelColor(level: LogicLevel | undefined): string {
  if (level === '1') return '#3ad389';
  if (level === '0') return '#6e727a';
  if (level === 'ERR') return '#ff9592';
  return '#ffca16';
}

export const BreadboardCanvas: React.FC<BreadboardCanvasProps> = ({
  circuit,
  simulation,
  interactionMode,
  selectedIcId,
  onSelectIc,
  onToggleSwitch,
  onAddWire,
  onDeleteWire,
  onPlaceComponentAt,
}) => {
  const [wireStart, setWireStart] = useState<string | null>(null);
  const [hoveredNode, setHoveredNode] = useState<string | null>(null);
  const [zoom, setZoom] = useState(1);

  const hoveredNet = useMemo(() => {
    if (!hoveredNode) return null;
    return simulation.node_to_net[hoveredNode] || null;
  }, [hoveredNode, simulation.node_to_net]);

  const handleHoleClick = (node: string, col?: number, row?: BreadboardRow) => {
    if (interactionMode === 'wire') {
      if (!wireStart) {
        setWireStart(node);
      } else if (wireStart === node) {
        setWireStart(null);
      } else {
        onAddWire(wireStart, node);
        setWireStart(null);
      }
      return;
    }
    if ((interactionMode === 'place_ic' || interactionMode === 'place_switch' || interactionMode === 'place_led') && col && row) {
      onPlaceComponentAt(col, row);
    }
  };

  const boardWidth = BOARD_LEFT + COLS.length * COL_PITCH + 40;
  const boardHeight = 432;

  return (
    <div className="flex flex-col bg-[#000000] border border-[#292d30] rounded-[16px] overflow-hidden">
      {/* Canvas Toolbar */}
      <div className="px-4 py-2.5 bg-[#000000] border-b border-[#292d30] flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-3 text-[12px] text-[#a1a4a5]">
          <span className="font-mono text-[#9281f7]">breadboard.830</span>
          {wireStart && (
            <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-[6px] border border-[#292d30] text-[#9281f7] font-mono">
              <Cable className="w-3 h-3" />
              from {wireStart} → select target
            </span>
          )}
        </div>
        <div className="flex items-center gap-1.5">
          <button
            onClick={() => setZoom((z) => Math.max(0.75, Number((z - 0.1).toFixed(2))))}
            className="p-1.5 rounded-[6px] border border-[#292d30] text-[#a1a4a5] hover:text-white hover:border-white transition-colors"
            title="Zoom Out"
          >
            <ZoomOut className="w-3.5 h-3.5" />
          </button>
          <span className="text-[11px] font-mono text-[#a1a4a5] w-11 text-center">{Math.round(zoom * 100)}%</span>
          <button
            onClick={() => setZoom((z) => Math.min(1.4, Number((z + 0.1).toFixed(2))))}
            className="p-1.5 rounded-[6px] border border-[#292d30] text-[#a1a4a5] hover:text-white hover:border-white transition-colors"
            title="Zoom In"
          >
            <ZoomIn className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => {
              setZoom(1);
              setWireStart(null);
            }}
            className="p-1.5 rounded-[6px] border border-[#292d30] text-[#a1a4a5] hover:text-white hover:border-white transition-colors"
            title="Reset View"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Scrollable SVG Workspace */}
      <div className="overflow-auto p-3 bg-[#000000]">
        <svg
          width={boardWidth * zoom}
          height={boardHeight * zoom}
          viewBox={`0 0 ${boardWidth} ${boardHeight}`}
          className="select-none mx-auto"
        >
          {/* Breadboard Chassis */}
          <rect
            x={12}
            y={12}
            width={boardWidth - 24}
            height={boardHeight - 24}
            rx={16}
            fill="#000000"
            stroke="#292d30"
            strokeWidth={1}
          />

          {/* Top & Bottom Power Rails */}
          {[
            { label: '+5V', node: 'rail:top:+5V', y: RAIL_TOP_Y, color: '#ff9592' },
            { label: 'GND', node: 'rail:top:GND', y: RAIL_TOP_Y + 20, color: '#6e727a' },
            { label: '+5V', node: 'rail:bot:+5V', y: RAIL_BOT_Y, color: '#ff9592' },
            { label: 'GND', node: 'rail:bot:GND', y: RAIL_BOT_Y + 20, color: '#6e727a' },
          ].map((rail) => {
            const isHighlighted = hoveredNet && simulation.node_to_net[rail.node] === hoveredNet;
            return (
              <g key={rail.node}>
                <text x={24} y={rail.y + 4} fill={rail.color} fontSize={10} fontFamily="JetBrains Mono, monospace">
                  {rail.label}
                </text>
                <line
                  x1={BOARD_LEFT}
                  y1={rail.y}
                  x2={boardWidth - 36}
                  y2={rail.y}
                  stroke={isHighlighted ? '#9281f7' : rail.color}
                  strokeOpacity={isHighlighted ? 0.9 : 0.35}
                  strokeWidth={isHighlighted ? 2.5 : 1.5}
                />
                {COLS.filter((_, idx) => idx % 2 === 0).map((col) => {
                  const x = BOARD_LEFT + (col - 5) * COL_PITCH;
                  return (
                    <circle
                      key={`${rail.node}-${col}`}
                      cx={x}
                      cy={rail.y}
                      r={4}
                      fill={wireStart === rail.node ? '#9281f7' : '#000000'}
                      stroke={rail.color}
                      strokeWidth={1.1}
                      className="cursor-pointer"
                      onMouseEnter={() => setHoveredNode(rail.node)}
                      onMouseLeave={() => setHoveredNode(null)}
                      onClick={() => handleHoleClick(rail.node)}
                    />
                  );
                })}
              </g>
            );
          })}

          {/* Column Numbers */}
          {COLS.map((col) => (
            <text
              key={`col-lbl-${col}`}
              x={BOARD_LEFT + (col - 5) * COL_PITCH}
              y={76}
              textAnchor="middle"
              fill={col % 5 === 0 ? '#9281f7' : '#464a4d'}
              fontSize={9}
              fontFamily="JetBrains Mono, monospace"
            >
              {col}
            </text>
          ))}

          {/* Center DIP Ravine */}
          <rect
            x={BOARD_LEFT - 12}
            y={TOP_STRIP_Y + 4 * ROW_PITCH + 16}
            width={COLS.length * COL_PITCH}
            height={24}
            rx={6}
            fill="#000000"
            stroke="#292d30"
          />
          <text
            x={boardWidth / 2}
            y={TOP_STRIP_Y + 4 * ROW_PITCH + 31}
            textAnchor="middle"
            fill="#464a4d"
            fontSize={9}
            fontFamily="JetBrains Mono, monospace"
          >
            CENTER IC DIP CHANNEL
          </text>

          {/* Terminal Strips */}
          {[...TOP_ROWS, ...BOT_ROWS].map((row) => {
            const isTop = TOP_ROWS.includes(row);
            const y = isTop ? TOP_STRIP_Y + TOP_ROWS.indexOf(row) * ROW_PITCH : BOT_STRIP_Y + BOT_ROWS.indexOf(row) * ROW_PITCH;
            return (
              <g key={`row-${row}`}>
                <text x={30} y={y + 3.5} fill="#6e727a" fontSize={10} fontFamily="JetBrains Mono, monospace">
                  {row}
                </text>
                {COLS.map((col) => {
                  const x = BOARD_LEFT + (col - 5) * COL_PITCH;
                  const node = `bb:${col}:${row}`;
                  const net = simulation.node_to_net[node];
                  const isNetHot = hoveredNet && net === hoveredNet;
                  const isWireStart = wireStart === node;
                  return (
                    <g key={node}>
                      {isNetHot && <circle cx={x} cy={y} r={7} fill="#9281f7" fillOpacity={0.22} />}
                      <rect
                        x={x - 4.5}
                        y={y - 4.5}
                        width={9}
                        height={9}
                        rx={2}
                        fill={isWireStart ? '#9281f7' : '#000000'}
                        stroke={isNetHot ? '#baa7ff' : '#292d30'}
                        strokeWidth={1}
                        className="cursor-pointer hover:stroke-white"
                        onMouseEnter={() => setHoveredNode(node)}
                        onMouseLeave={() => setHoveredNode(null)}
                        onClick={() => handleHoleClick(node, col, row)}
                      />
                    </g>
                  );
                })}
              </g>
            );
          })}

          {/* Integrated Circuits */}
          {circuit.ic_placements.map((ic) => {
            const model = IC_LIBRARY[ic.part_number];
            if (!model) return null;
            const half = model.pin_count / 2;
            const xLeft = BOARD_LEFT + (ic.start_col - 5) * COL_PITCH - 8;
            const width = (half - 1) * COL_PITCH + 16;
            const yTop = TOP_STRIP_Y + 4 * ROW_PITCH + 4;
            const height = BOT_STRIP_Y - yTop - 4;
            const isSelected = selectedIcId === ic.id;
            const pins = simulation.pin_states[ic.id] || [];

            return (
              <g key={ic.id} onClick={() => onSelectIc?.(ic.id)} className="cursor-pointer">
                {pins.map((p) => {
                  const hole = icPinToBreadboardNode(ic.start_col, p.pin, model.pin_count, ic.orientation);
                  const pt = nodeCoords(hole);
                  if (!pt) return null;
                  return (
                    <g key={`${ic.id}-p-${p.pin}`}>
                      <circle cx={pt.x} cy={pt.y} r={4.2} fill={levelColor(p.level)} stroke="#000000" strokeWidth={1} />
                      <title>{`Pin ${p.pin} (${p.name}): ${p.level}`}</title>
                    </g>
                  );
                })}

                <rect
                  x={xLeft}
                  y={yTop}
                  width={width}
                  height={height}
                  rx={6}
                  fill="#0b0e14"
                  stroke={isSelected ? '#ffffff' : '#292d30'}
                  strokeWidth={isSelected ? 1.5 : 1}
                />
                {ic.orientation === 'normal' ? (
                  <path
                    d={`M ${xLeft} ${yTop + height / 2 - 7} A 7 7 0 0 1 ${xLeft} ${yTop + height / 2 + 7}`}
                    fill="#000000"
                    stroke="#6e727a"
                  />
                ) : (
                  <path
                    d={`M ${xLeft + width} ${yTop + height / 2 - 7} A 7 7 0 0 0 ${xLeft + width} ${yTop + height / 2 + 7}`}
                    fill="#000000"
                    stroke="#ff9592"
                  />
                )}
                <text
                  x={xLeft + width / 2}
                  y={yTop + height / 2 - 2}
                  textAnchor="middle"
                  fill="#ffffff"
                  fontSize={11}
                  fontFamily="JetBrains Mono, monospace"
                >
                  {model.variant}
                </text>
                <text
                  x={xLeft + width / 2}
                  y={yTop + height / 2 + 12}
                  textAnchor="middle"
                  fill="#9281f7"
                  fontSize={9}
                  fontFamily="JetBrains Mono, monospace"
                >
                  {ic.label}
                </text>
              </g>
            );
          })}

          {/* Interactive Switches */}
          {circuit.switches.map((sw) => {
            const pt = nodeCoords(`bb:${sw.col}:${sw.row}`);
            if (!pt) return null;
            const on = sw.state === 1;
            return (
              <g key={sw.id} onClick={() => onToggleSwitch(sw.id)} className="cursor-pointer">
                <rect
                  x={pt.x - 16}
                  y={pt.y + 12}
                  width={32}
                  height={44}
                  rx={6}
                  fill="#000000"
                  stroke={on ? '#3ad389' : '#292d30'}
                  strokeWidth={1}
                />
                <rect
                  x={pt.x - 10}
                  y={on ? pt.y + 18 : pt.y + 34}
                  width={20}
                  height={16}
                  rx={3}
                  fill={on ? '#3ad389' : '#464a4d'}
                />
                <text
                  x={pt.x}
                  y={pt.y + 70}
                  textAnchor="middle"
                  fill="#f0f0f0"
                  fontSize={10}
                  fontFamily="JetBrains Mono, monospace"
                >
                  {sw.label}:{sw.state}
                </text>
              </g>
            );
          })}

          {/* Output LEDs */}
          {circuit.leds.map((led) => {
            const pt = nodeCoords(`bb:${led.col}:${led.row}`);
            if (!pt) return null;
            const state = simulation.led_states[led.id];
            const lit = state?.lit;
            const dotColor =
              led.color === 'amber' ? '#ffca16' : led.color === 'red' ? '#ff9592' : led.color === 'violet' ? '#9281f7' : '#3ad389';
            return (
              <g key={led.id}>
                <circle
                  cx={pt.x}
                  cy={pt.y + 28}
                  r={10}
                  fill={lit ? dotColor : '#000000'}
                  stroke={lit ? '#ffffff' : '#292d30'}
                  strokeWidth={1.2}
                />
                <text
                  x={pt.x}
                  y={pt.y + 52}
                  textAnchor="middle"
                  fill={lit ? '#ffffff' : '#a1a4a5'}
                  fontSize={10}
                  fontFamily="JetBrains Mono, monospace"
                >
                  {led.label} ({state?.level || 'X'})
                </text>
              </g>
            );
          })}

          {/* Jumper Wires */}
          {circuit.wires.map((wire, idx) => {
            const p1 = nodeCoords(wire.from);
            const p2 = nodeCoords(wire.to);
            if (!p1 || !p2) return null;
            const midX = (p1.x + p2.x) / 2;
            const arcOffset = ((idx % 4) + 1) * 10 * (p1.y < 200 ? -1 : 1);
            const midY = (p1.y + p2.y) / 2 + arcOffset;
            const d = `M ${p1.x} ${p1.y} Q ${midX} ${midY} ${p2.x} ${p2.y}`;
            return (
              <g key={wire.id} className="group">
                <path d={d} fill="none" stroke={wire.color} strokeWidth={2.2} strokeLinecap="round" opacity={0.9} />
                <circle cx={p1.x} cy={p1.y} r={2.8} fill={wire.color} />
                <circle cx={p2.x} cy={p2.y} r={2.8} fill={wire.color} />
                <circle
                  cx={midX}
                  cy={(p1.y + p2.y) / 2 + arcOffset * 0.5}
                  r={6}
                  fill="#000000"
                  stroke={wire.color}
                  strokeWidth={1.2}
                  className="opacity-0 group-hover:opacity-100 cursor-pointer transition-opacity"
                  onClick={() => onDeleteWire(wire.id)}
                >
                  <title>{`Remove wire: ${wire.label || `${wire.from} → ${wire.to}`}`}</title>
                </circle>
              </g>
            );
          })}
        </svg>
      </div>

      {/* Status Footer */}
      <div className="px-4 py-2.5 bg-[#000000] border-t border-[#292d30] flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-[#a1a4a5]">
        <div className="flex flex-wrap items-center gap-4">
          <span className="inline-flex items-center gap-1.5"><span className="w-1.5 h-1.5 rounded-full bg-[#3ad389]" /> HIGH (1)</span>
          <span className="inline-flex items-center gap-1.5"><span className="w-1.5 h-1.5 rounded-full bg-[#6e727a]" /> LOW (0)</span>
          <span className="inline-flex items-center gap-1.5"><span className="w-1.5 h-1.5 rounded-full bg-[#ffca16]" /> FLOAT (X)</span>
          <span className="inline-flex items-center gap-1.5"><span className="w-1.5 h-1.5 rounded-full bg-[#ff9592]" /> ERR</span>
        </div>
        <div className="flex items-center gap-3">
          <span>{circuit.wires.length} wires</span>
          {circuit.wires.length > 0 && (
            <button
              onClick={() => onDeleteWire(circuit.wires[circuit.wires.length - 1].id)}
              className="inline-flex items-center gap-1 text-[#a1a4a5] hover:text-[#ff9592]"
            >
              <Trash2 className="w-3 h-3" /> remove_last
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

