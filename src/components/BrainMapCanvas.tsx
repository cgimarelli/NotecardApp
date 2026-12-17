import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  LayoutGrid,
  Link2,
  Maximize2,
  Minus,
  PencilLine,
  Plus,
  Trash2,
  Unlink,
} from 'lucide-react';
import { BrainMapConnection, Notecard } from '../types/workspace';
import { compareDesignations, formatDesignation } from '../utils/designation';
import { buildPaperBackgroundStyle } from './PaperSurface';

interface BrainMapCanvasProps {
  cards: Notecard[];
  connections: BrainMapConnection[];
  folderName: string;
  onMoveCard: (cardId: string, pos: { x: number; y: number }) => void;
  onBatchMoveCards: (updates: Array<{ id: string; x: number; y: number }>) => void;
  onOpenCard: (cardId: string) => void;
  onCreateCardAt: (pos: { x: number; y: number }) => void;
  onCreateConnection: (fromCardId: string, toCardId: string) => void;
  onUpdateConnectionLabel: (connectionId: string, label: string) => void;
  onDeleteConnection: (connectionId: string) => void;
}

const CARD_W = 270;
const CARD_H = 162; // exact 5:3 landscape ratio

export const BrainMapCanvas: React.FC<BrainMapCanvasProps> = ({
  cards,
  connections,
  folderName,
  onMoveCard,
  onBatchMoveCards,
  onOpenCard,
  onCreateCardAt,
  onCreateConnection,
  onUpdateConnectionLabel,
  onDeleteConnection,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);

  const [pan, setPan] = useState({ x: 40, y: 40 });
  const [zoom, setZoom] = useState(1);

  const [connectMode, setConnectMode] = useState(false);
  const [linkSourceId, setLinkSourceId] = useState<string | null>(null);
  const [selectedConnectionId, setSelectedConnectionId] = useState<string | null>(
    null
  );
  const [labelDraft, setLabelDraft] = useState('');

  // Pointer tracking for smooth 1-finger pan, 2-finger pinch-to-zoom, and card dragging
  const activePointersRef = useRef<Map<number, { x: number; y: number }>>(
    new Map()
  );
  const gestureRef = useRef<
    | { type: 'none' }
    | { type: 'pan'; startPan: { x: number; y: number }; startPt: { x: number; y: number } }
    | {
        type: 'pinch';
        startZoom: number;
        startPan: { x: number; y: number };
        startDist: number;
        startMid: { x: number; y: number };
      }
    | {
        type: 'drag-card';
        cardId: string;
        startCardPos: { x: number; y: number };
        startClient: { x: number; y: number };
        moved: boolean;
      }
  >({ type: 'none' });

  const clampZoom = (z: number) => Math.max(0.35, Math.min(2.2, z));

  const fitView = useCallback(() => {
    const el = containerRef.current;
    if (!el || cards.length === 0) {
      setPan({ x: 40, y: 40 });
      setZoom(1);
      return;
    }

    const rect = el.getBoundingClientRect();
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;

    for (const c of cards) {
      minX = Math.min(minX, c.mapPosition.x);
      minY = Math.min(minY, c.mapPosition.y);
      maxX = Math.max(maxX, c.mapPosition.x + CARD_W);
      maxY = Math.max(maxY, c.mapPosition.y + CARD_H);
    }

    const padding = 64;
    const contentW = Math.max(100, maxX - minX);
    const contentH = Math.max(100, maxY - minY);
    const nextZoom = clampZoom(
      Math.min(
        (rect.width - padding * 2) / contentW,
        (rect.height - padding * 2) / contentH,
        1.1
      )
    );

    const nextPanX = (rect.width - contentW * nextZoom) / 2 - minX * nextZoom;
    const nextPanY = (rect.height - contentH * nextZoom) / 2 - minY * nextZoom;

    setZoom(Number(nextZoom.toFixed(3)));
    setPan({ x: nextPanX, y: nextPanY });
  }, [cards]);

  // Fit on initial mount if cards exist
  const didInitialFitRef = useRef(false);
  useEffect(() => {
    if (!didInitialFitRef.current && cards.length > 0) {
      didInitialFitRef.current = true;
      fitView();
    }
  }, [cards.length, fitView]);

  const handleWheel = (e: React.WheelEvent) => {
    e.preventDefault();
    const el = containerRef.current;
    if (!el) return;

    const rect = el.getBoundingClientRect();
    const cursorX = e.clientX - rect.left;
    const cursorY = e.clientY - rect.top;

    // Zoom with wheel (pinch trackpad sends ctrlKey: true, or standard scroll wheel zooms smoothly)
    const factor = e.deltaY < 0 ? 1.08 : 0.92;
    const nextZoom = clampZoom(zoom * factor);
    const scaleRatio = nextZoom / zoom;

    setPan({
      x: cursorX - (cursorX - pan.x) * scaleRatio,
      y: cursorY - (cursorY - pan.y) * scaleRatio,
    });
    setZoom(Number(nextZoom.toFixed(3)));
  };

  const handleCanvasPointerDown = (e: React.PointerEvent) => {
    if ((e.target as HTMLElement).closest('[data-canvas-ui="true"]')) return;

    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    activePointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (activePointersRef.current.size === 2) {
      const pts = Array.from(activePointersRef.current.values());
      const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      const rect = containerRef.current?.getBoundingClientRect();
      const midX = (pts[0].x + pts[1].x) / 2 - (rect?.left ?? 0);
      const midY = (pts[0].y + pts[1].y) / 2 - (rect?.top ?? 0);

      gestureRef.current = {
        type: 'pinch',
        startZoom: zoom,
        startPan: { ...pan },
        startDist: Math.max(10, dist),
        startMid: { x: midX, y: midY },
      };
    } else if (activePointersRef.current.size === 1) {
      gestureRef.current = {
        type: 'pan',
        startPan: { ...pan },
        startPt: { x: e.clientX, y: e.clientY },
      };
      setSelectedConnectionId(null);
    }
  };

  const handleCardPointerDown = (e: React.PointerEvent, card: Notecard) => {
    if ((e.target as HTMLElement).closest('[data-card-action="true"]')) return;
    e.stopPropagation();

    if (connectMode) {
      if (!linkSourceId) {
        setLinkSourceId(card.id);
      } else if (linkSourceId === card.id) {
        setLinkSourceId(null);
      } else {
        onCreateConnection(linkSourceId, card.id);
        setLinkSourceId(null);
        setConnectMode(false);
      }
      return;
    }

    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    gestureRef.current = {
      type: 'drag-card',
      cardId: card.id,
      startCardPos: { ...card.mapPosition },
      startClient: { x: e.clientX, y: e.clientY },
      moved: false,
    };
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (activePointersRef.current.has(e.pointerId)) {
      activePointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    }

    const g = gestureRef.current;

    if (g.type === 'pinch' && activePointersRef.current.size === 2) {
      const pts = Array.from(activePointersRef.current.values());
      const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      const rect = containerRef.current?.getBoundingClientRect();
      const midX = (pts[0].x + pts[1].x) / 2 - (rect?.left ?? 0);
      const midY = (pts[0].y + pts[1].y) / 2 - (rect?.top ?? 0);

      const nextZoom = clampZoom(g.startZoom * (dist / g.startDist));
      const scaleRatio = nextZoom / g.startZoom;

      setZoom(Number(nextZoom.toFixed(3)));
      setPan({
        x: midX - (g.startMid.x - g.startPan.x) * scaleRatio,
        y: midY - (g.startMid.y - g.startPan.y) * scaleRatio,
      });
      return;
    }

    if (g.type === 'pan' && activePointersRef.current.size === 1) {
      const dx = e.clientX - g.startPt.x;
      const dy = e.clientY - g.startPt.y;
      setPan({ x: g.startPan.x + dx, y: g.startPan.y + dy });
      return;
    }

    if (g.type === 'drag-card') {
      const dx = (e.clientX - g.startClient.x) / zoom;
      const dy = (e.clientY - g.startClient.y) / zoom;
      if (Math.abs(dx) > 3 || Math.abs(dy) > 3) {
        g.moved = true;
      }
      if (g.moved) {
        onMoveCard(g.cardId, {
          x: Math.round(g.startCardPos.x + dx),
          y: Math.round(g.startCardPos.y + dy),
        });
      }
    }
  };

  const handlePointerUpOrCancel = (e: React.PointerEvent) => {
    activePointersRef.current.delete(e.pointerId);
    if (activePointersRef.current.size < 2 && gestureRef.current.type === 'pinch') {
      gestureRef.current = { type: 'none' };
    } else if (activePointersRef.current.size === 0) {
      gestureRef.current = { type: 'none' };
    }
  };

  const handleAutoArrange = () => {
    const sorted = [...cards].sort((a, b) =>
      compareDesignations(a.designation, b.designation)
    );
    const cols = Math.max(2, Math.ceil(Math.sqrt(sorted.length)));
    const gapX = 56;
    const gapY = 56;
    const updates = sorted.map((card, i) => {
      const col = i % cols;
      const row = Math.floor(i / cols);
      return {
        id: card.id,
        x: 60 + col * (CARD_W + gapX),
        y: 60 + row * (CARD_H + gapY),
      };
    });
    onBatchMoveCards(updates);
    setTimeout(() => fitView(), 30);
  };

  const handleCreateCenterCard = () => {
    const el = containerRef.current;
    if (!el) {
      onCreateCardAt({ x: 120, y: 120 });
      return;
    }
    const rect = el.getBoundingClientRect();
    const worldX = (rect.width / 2 - pan.x) / zoom - CARD_W / 2;
    const worldY = (rect.height / 2 - pan.y) / zoom - CARD_H / 2;
    onCreateCardAt({
      x: Math.round(worldX + (Math.random() - 0.5) * 40),
      y: Math.round(worldY + (Math.random() - 0.5) * 40),
    });
  };

  const cardById = new Map(cards.map((c) => [c.id, c]));
  const visibleConnections = connections.filter(
    (conn) => cardById.has(conn.fromCardId) && cardById.has(conn.toCardId)
  );
  const selectedConnection = visibleConnections.find(
    (c) => c.id === selectedConnectionId
  );

  return (
    <div
      ref={containerRef}
      onWheel={handleWheel}
      onPointerDown={handleCanvasPointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUpOrCancel}
      onPointerCancel={handlePointerUpOrCancel}
      className="relative h-full w-full overflow-hidden bg-[#ECEAE3] select-none"
      style={{
        touchAction: 'none',
        backgroundImage:
          'radial-gradient(circle, rgba(26, 25, 23, 0.14) 1px, transparent 1px)',
        backgroundSize: `${24 * zoom}px ${24 * zoom}px`,
        backgroundPosition: `${pan.x}px ${pan.y}px`,
      }}
    >
      {/* Top-Left Canvas Guidance Bar */}
      <div
        data-canvas-ui="true"
        className="absolute top-3 left-3 right-3 z-20 flex flex-wrap items-center justify-between gap-2 pointer-events-none"
      >
        <div className="pointer-events-auto flex flex-wrap items-center gap-2 rounded-lg border border-[#DCD9D0] bg-[#FCFBF8]/95 px-3 py-1.5 shadow-sm backdrop-blur-xs">
          <span className="text-xs font-semibold text-[#1A1917] truncate max-w-[160px] sm:max-w-[240px]">
            {folderName}
          </span>
          <span aria-hidden="true" className="text-[#C2BEB5]">
            ·
          </span>
          <span className="font-mono text-xs tabular-nums text-[#6B675E]">
            {cards.length} {cards.length === 1 ? 'card' : 'cards'}
          </span>
        </div>

        <div className="pointer-events-auto flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              setConnectMode((v) => !v);
              setLinkSourceId(null);
            }}
            className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-lg px-3 text-xs font-medium shadow-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              connectMode
                ? 'bg-[#234B82] text-white'
                : 'border border-[#DCD9D0] bg-[#FCFBF8]/95 text-[#1A1917] hover:bg-[#EAE8E1]'
            }`}
          >
            {connectMode ? (
              <Unlink className="h-3.5 w-3.5" />
            ) : (
              <Link2 className="h-3.5 w-3.5" />
            )}
            <span>
              {connectMode
                ? linkSourceId
                  ? 'Tap 2nd card...'
                  : 'Tap 1st card...'
                : 'Connect Cards'}
            </span>
          </button>

          <button
            type="button"
            onClick={handleAutoArrange}
            title="Sort and arrange cards by designation order"
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-[#DCD9D0] bg-[#FCFBF8]/95 px-3 text-xs font-medium text-[#1A1917] shadow-sm hover:bg-[#EAE8E1] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <LayoutGrid className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Arrange by Order</span>
            <span className="sm:hidden">Arrange</span>
          </button>

          <button
            type="button"
            onClick={handleCreateCenterCard}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-[#1A1917] px-3 text-xs font-medium text-white shadow-sm hover:bg-[#33312D] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>New Card</span>
          </button>
        </div>
      </div>

      {/* World Coordinate Layer */}
      <div
        className="absolute top-0 left-0 origin-top-left"
        style={{
          transform: `translate3d(${pan.x}px, ${pan.y}px, 0) scale(${zoom})`,
        }}
      >
        {/* SVG Connection Threads */}
        <svg
          className="overflow-visible pointer-events-none"
          width={1}
          height={1}
        >
          <defs>
            <marker
              id="map-arrow"
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth="6"
              markerHeight="6"
              orient="auto-start-reverse"
            >
              <path d="M 0 1 L 10 5 L 0 9 z" fill="#234B82" />
            </marker>
          </defs>

          {visibleConnections.map((conn) => {
            const from = cardById.get(conn.fromCardId);
            const to = cardById.get(conn.toCardId);
            if (!from || !to) return null;

            const x1 = from.mapPosition.x + CARD_W / 2;
            const y1 = from.mapPosition.y + CARD_H / 2;
            const x2 = to.mapPosition.x + CARD_W / 2;
            const y2 = to.mapPosition.y + CARD_H / 2;

            const midX = (x1 + x2) / 2;
            const midY = (y1 + y2) / 2;
            const dx = x2 - x1;
            const ctrlOffset = Math.min(80, Math.abs(dx) * 0.25 + 24);
            const pathD = `M ${x1} ${y1} Q ${midX} ${midY - ctrlOffset} ${x2} ${y2}`;
            const isSelected = conn.id === selectedConnectionId;

            return (
              <g key={conn.id} className="pointer-events-auto cursor-pointer">
                {/* Invisible wider hit area for mobile taps */}
                <path
                  d={pathD}
                  fill="none"
                  stroke="transparent"
                  strokeWidth={20}
                  onClick={(e) => {
                    e.stopPropagation();
                    setSelectedConnectionId(conn.id);
                    setLabelDraft(conn.label ?? '');
                  }}
                />
                <path
                  d={pathD}
                  fill="none"
                  stroke={isSelected ? '#B53D3D' : '#234B82'}
                  strokeWidth={isSelected ? 2.5 : 1.75}
                  strokeDasharray={isSelected ? undefined : '5 4'}
                  markerEnd="url(#map-arrow)"
                  onClick={(e) => {
                    e.stopPropagation();
                    setSelectedConnectionId(conn.id);
                    setLabelDraft(conn.label ?? '');
                  }}
                />
                {conn.label && (
                  <g
                    transform={`translate(${midX}, ${midY - ctrlOffset / 2})`}
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedConnectionId(conn.id);
                      setLabelDraft(conn.label ?? '');
                    }}
                  >
                    <rect
                      x={-Math.max(24, conn.label.length * 4 + 10)}
                      y={-11}
                      width={Math.max(48, conn.label.length * 8 + 20)}
                      height={22}
                      rx={4}
                      fill="#FCFBF8"
                      stroke={isSelected ? '#B53D3D' : '#DCD9D0'}
                    />
                    <text
                      textAnchor="middle"
                      dominantBaseline="central"
                      fontSize={11}
                      fill="#1A1917"
                      fontFamily="Plus Jakarta Sans, sans-serif"
                    >
                      {conn.label}
                    </text>
                  </g>
                )}
              </g>
            );
          })}
        </svg>

        {/* Draggable 5x3 Notecards */}
        {cards.map((card) => {
          const isLinkSource = linkSourceId === card.id;
          const desig = formatDesignation(card.designation);
          const patternStyle = buildPaperBackgroundStyle({
            ...card.paper,
            lineSpacing: Math.max(16, Math.round(card.paper.lineSpacing * 0.72)),
            gridSpacing: Math.max(12, Math.round(card.paper.gridSpacing * 0.78)),
          });

          return (
            <div
              key={card.id}
              onPointerDown={(e) => handleCardPointerDown(e, card)}
              onDoubleClick={(e) => {
                e.stopPropagation();
                onOpenCard(card.id);
              }}
              style={{
                width: `${CARD_W}px`,
                height: `${CARD_H}px`,
                transform: `translate3d(${card.mapPosition.x}px, ${card.mapPosition.y}px, 0)`,
              }}
              className={`paper-sheet absolute top-0 left-0 flex flex-col overflow-hidden rounded-lg border transition-shadow ${
                isLinkSource
                  ? 'border-[#234B82] ring-2 ring-[#234B82]/35'
                  : connectMode
                    ? 'border-[#234B82]/60 hover:ring-2 hover:ring-[#234B82]/25 cursor-crosshair'
                    : 'border-[#DCD9D0] hover:border-[#B8B3A7] cursor-grab active:cursor-grabbing'
              }`}
            >
              {/* Card Header */}
              <div
                className="flex shrink-0 items-center justify-between gap-2 px-3 py-1.5"
                style={{
                  borderBottom: '1.5px solid rgba(188, 63, 63, 0.28)',
                }}
              >
                <div className="min-w-0 flex-1">
                  <div className="truncate text-xs font-semibold text-[#1A1917]">
                    {card.title || 'Untitled Card'}
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-1">
                  {desig && (
                    <span className="font-mono text-[10px] font-medium text-[#234B82] tabular-nums">
                      {desig}
                    </span>
                  )}
                  <button
                    type="button"
                    data-card-action="true"
                    onClick={(e) => {
                      e.stopPropagation();
                      onOpenCard(card.id);
                    }}
                    title="Open card editor"
                    aria-label={`Open ${card.title || 'card'}`}
                    className="flex h-7 w-7 items-center justify-center rounded text-[#57544D] hover:bg-[#EAE8E1] hover:text-[#1A1917] cursor-pointer"
                  >
                    <PencilLine className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              {/* Card Body Preview */}
              <div
                className="flex-1 overflow-hidden px-3 py-1.5 text-[11px] leading-[1.45] text-[#3A3833] whitespace-pre-wrap"
                style={patternStyle}
              >
                {card.content || (
                  <span className="italic text-[#A5A197]">Empty card...</span>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Empty Folder Prompt */}
      {cards.length === 0 && (
        <div
          data-canvas-ui="true"
          className="pointer-events-none absolute inset-0 flex items-center justify-center p-6"
        >
          <div className="pointer-events-auto max-w-sm rounded-lg border border-[#DCD9D0] bg-[#FCFBF8] p-6 text-center shadow-sm">
            <p className="font-display text-lg font-medium text-[#1A1917]">
              Blank Brain Map
            </p>
            <p className="mt-1.5 text-xs text-[#6B675E] leading-relaxed">
              Add 5×3 notecards to this folder, drag them freely to arrange your
              thoughts, pinch to zoom, and connect related ideas.
            </p>
            <button
              type="button"
              onClick={handleCreateCenterCard}
              className="mt-4 inline-flex min-h-[42px] items-center gap-1.5 rounded-md bg-[#234B82] px-4 text-xs font-medium text-white hover:bg-[#1C3D6B] cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              <span>Create First Card</span>
            </button>
          </div>
        </div>
      )}

      {/* Selected Connection Editor Bar */}
      {selectedConnection && (
        <div
          data-canvas-ui="true"
          className="absolute bottom-16 sm:bottom-4 left-1/2 z-20 -translate-x-1/2 flex items-center gap-2 rounded-lg border border-[#DCD9D0] bg-[#FCFBF8] px-3 py-2 shadow-md"
        >
          <input
            type="text"
            value={labelDraft}
            onChange={(e) => {
              setLabelDraft(e.target.value);
              onUpdateConnectionLabel(selectedConnection.id, e.target.value);
            }}
            placeholder="Connection label (e.g. leads to)"
            className="min-h-[36px] w-44 sm:w-56 rounded border border-[#DCD9D0] bg-[#F4F3EF] px-2.5 text-xs text-[#1A1917] focus:border-[#234B82] focus:outline-none"
          />
          <button
            type="button"
            onClick={() => {
              onDeleteConnection(selectedConnection.id);
              setSelectedConnectionId(null);
            }}
            aria-label="Delete connection"
            className="flex min-h-[36px] min-w-[36px] items-center justify-center rounded text-[#B53D3D] hover:bg-[#B53D3D]/10 cursor-pointer"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Bottom-Right Zoom Controls */}
      <div
        data-canvas-ui="true"
        className="absolute bottom-3 right-3 z-20 flex items-center gap-1 rounded-lg border border-[#DCD9D0] bg-[#FCFBF8]/95 p-1 shadow-sm backdrop-blur-xs"
      >
        <button
          type="button"
          onClick={() => setZoom((z) => clampZoom(Number((z - 0.15).toFixed(2))))}
          aria-label="Zoom out map"
          className="flex min-h-[38px] min-w-[38px] items-center justify-center rounded text-[#3A3833] hover:bg-[#EAE8E1] cursor-pointer"
        >
          <Minus className="h-4 w-4" />
        </button>
        <span className="font-mono text-xs tabular-nums text-[#57544D] px-1.5">
          {Math.round(zoom * 100)}%
        </span>
        <button
          type="button"
          onClick={() => setZoom((z) => clampZoom(Number((z + 0.15).toFixed(2))))}
          aria-label="Zoom in map"
          className="flex min-h-[38px] min-w-[38px] items-center justify-center rounded text-[#3A3833] hover:bg-[#EAE8E1] cursor-pointer"
        >
          <Plus className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={fitView}
          title="Fit all cards"
          aria-label="Fit all cards"
          className="flex min-h-[38px] min-w-[38px] items-center justify-center rounded text-[#3A3833] hover:bg-[#EAE8E1] cursor-pointer"
        >
          <Maximize2 className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
};
