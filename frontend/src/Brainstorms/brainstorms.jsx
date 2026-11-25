import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useBrainstorm } from "./useBrainstorm.js";
import "./brainstorm.css";

const HUES = [20, 210, 140, 280, 350, 180];

// Main idea = brightest, each level below it gets darker
function buildColors(nodes) {
  const byId = new Map(nodes.map((n) => [n.id, n]));
  const colors = {};
  for (const n of nodes) {
    let root = n;
    let depth = 0;
    while (root.parentId && byId.has(root.parentId)) {
      root = byId.get(root.parentId);
      depth++;
    }
    const lightness = Math.max(22, 75 - depth * 10);
    colors[n.id] = `hsl(${root.hue ?? HUES[0]} 60% ${lightness}%)`;
  }
  return colors;
}

/* ------------------------------------------------------------------ */
/* Outer component: finds the plan. Has no map logic of its own.       */
/* ------------------------------------------------------------------ */
export default function Brainstorm() {
  const { planId } = useParams();
  const { brainstorm, loading, error, saveBrainstorm } = useBrainstorm(planId);

  if (loading) return <p>Loading...</p>;

  return (
    <BrainstormMap
      key={planId}
      brainstorm={brainstorm}
      saveBrainstorm={saveBrainstorm}
      error={error}
    />
  );
}

/* ------------------------------------------------------------------ */
/* Inner component: the actual mind map                                */
/* ------------------------------------------------------------------ */
function BrainstormMap({ brainstorm, saveBrainstorm, error }) {
  // The map's own copy of the nodes: dragging updates this, not the database
  const [nodes, setNodes] = useState(
    () =>
      brainstorm?.nodes ?? [
        { id: "root", parentId: null, text: "", x: 0, y: 0, hue: HUES[0] },
      ]
  );
  const [title, setTitle] = useState(brainstorm?.title ?? "");
  const nodesRef = useRef(nodes);   // always the newest list, usable inside event handlers
  const titleRef = useRef(title);
  const [view, setView] = useState({ x: 400, y: 300, scale: 1 });
  const [menu, setMenu] = useState(null);   // { nodeId, x, y } or null
  const [confirmClear, setConfirmClear] = useState(false);
  const [confirmBox, setConfirmBox] = useState(null);   // { message, onYes } or null

  const mapRef = useRef(null);
  const dragId = useRef(null);
  const last = useRef({ x: 0, y: 0 });
  const inputRefs = useRef({});

  const colors = useMemo(() => buildColors(nodes), [nodes]);
  const menuNode = menu ? nodes.find((n) => n.id === menu.nodeId) : null;

  // Start with the view centered on the map
  useLayoutEffect(() => {
    const rect = mapRef.current?.getBoundingClientRect();
    if (rect) setView((v) => ({ ...v, x: rect.width / 2, y: rect.height / 2 }));
  }, []);

  // Zoom. Must be a native listener with passive:false, otherwise
  // preventDefault is ignored and the whole page zooms/scrolls too.
  useEffect(() => {
    const el = mapRef.current;
    if (!el) return;

    const onWheel = (e) => {
      e.preventDefault();
      const rect = el.getBoundingClientRect();
      const cx = e.clientX - rect.left;
      const cy = e.clientY - rect.top;
      // Trackpad pinch arrives as ctrl+wheel with small deltas
      const factor = Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0015));
      setView((v) => {
        const scale = Math.min(3, Math.max(0.2, v.scale * factor));
        const k = scale / v.scale;
        return { scale, x: cx - (cx - v.x) * k, y: cy - (cy - v.y) * k };
      });
    };

    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, []);

  // Close the right-click menu on click, scroll or Escape
  useEffect(() => {
    if (!menu) return;
    const close = () => setMenu(null);
    const onKey = (e) => {
      if (e.key === "Escape") close();
    };
    window.addEventListener("click", close);
    window.addEventListener("wheel", close);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("click", close);
      window.removeEventListener("wheel", close);
      window.removeEventListener("keydown", onKey);
    };
  }, [menu]);

  // ---- data helpers ----
  const patchNode = (id, patch) =>
    nodesRef.current.map((n) => (n.id === id ? { ...n, ...patch } : n));

  // update the screen and save
  const persist = (next) => {
    nodesRef.current = next;
    setNodes(next);
    saveBrainstorm(titleRef.current, next);
  };

  const updateTitle = (nextTitle) => {
    titleRef.current = nextTitle;
    setTitle(nextTitle);
    saveBrainstorm(nextTitle, nodesRef.current);
  };

  const addChild = (parent) => {
    const current = nodesRef.current;
    const angle = current.filter((n) => n.parentId === parent.id).length * 0.9;
    persist([
      ...current,
      {
        id: crypto.randomUUID(),
        parentId: parent.id,
        text: "",
        x: parent.x + Math.cos(angle) * 180,
        y: parent.y + Math.sin(angle) * 180,
      },
    ]);
  };

  const addRoot = () => {
    const rect = mapRef.current.getBoundingClientRect();
    const x = (rect.width / 2 - view.x) / view.scale;
    const y = (rect.height / 2 - view.y) / view.scale;
    const current = nodesRef.current;
    const rootCount = current.filter((n) => !n.parentId).length;
    persist([
      ...current,
      { id: crypto.randomUUID(), parentId: null, text: "", x, y, hue: HUES[rootCount % HUES.length] },
    ]);
  };

  // removes a circle and everything branching from it
  const deleteTree = (node) => {
    const current = nodesRef.current;
    const doomed = new Set([node.id]);
    let grew = true;
    while (grew) {
      grew = false;
      current.forEach((n) => {
        if (!doomed.has(n.id) && doomed.has(n.parentId)) {
          doomed.add(n.id);
          grew = true;
        }
      });
    }
    persist(current.filter((n) => !doomed.has(n.id)));
  };

  const removeNode = (node) => {
    if (!node.parentId) {
      // main idea: ask first, using our own dialog (window.confirm gets blocked)
      setConfirmBox({
        message: "Delete this Node and everything branched from it?",
        onYes: () => deleteTree(node),
      });
      return;
    }
    deleteTree(node);   // branches delete straight away
  };

  const clearMap = () => {
    if (!confirmClear) {
      setConfirmClear(true);
      setTimeout(() => setConfirmClear(false), 3000);
      return;
    }
    setConfirmClear(false);
    persist([]);
  };

  const editNode = (node) => {
    const input = inputRefs.current[node.id];
    input?.focus();
    input?.select();
  };

  const openMenu = (e, node) => {
    e.preventDefault();
    e.stopPropagation();
    setMenu({ nodeId: node.id, x: e.clientX, y: e.clientY });
  };

  // ---- pointer: drag a circle or pan the map ----
  const onPointerDown = (e) => {
    if (e.button !== 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    last.current = { x: e.clientX, y: e.clientY };
  };

  const onPointerMove = (e) => {
    if (!(e.buttons & 1)) return;
    const dx = e.clientX - last.current.x;
    const dy = e.clientY - last.current.y;
    last.current = { x: e.clientX, y: e.clientY };

    if (dragId.current) {
      // local only: no database work while the mouse is moving
      const id = dragId.current;
      const next = nodesRef.current.map((n) =>
        n.id === id ? { ...n, x: n.x + dx / view.scale, y: n.y + dy / view.scale } : n
      );
      nodesRef.current = next;
      setNodes(next);
    } else {
      setView((v) => ({ ...v, x: v.x + dx, y: v.y + dy }));
    }
  };

  // save once, when the mouse is released
  const endDrag = () => {
    if (dragId.current) {
      saveBrainstorm(titleRef.current, nodesRef.current);
      dragId.current = null;
    }
  };

  const stop = (e) => e.stopPropagation();

  return (
    <section className="brainstorm-page">
      <Link to="/plans">← Back to Plans</Link>
      {error && <p role="alert">{error}</p>}
      <div className="brainstorm-bar">
        <label>
          <span>Brainstorm Title: </span>
          <input
            value={title}
            onChange={(e) => updateTitle(e.target.value)}
          />
        </label>
        <button type="button" onClick={addRoot}>New brainstorm</button>
        <button type="button" onClick={clearMap}>{confirmClear ? "Click again to confirm" : "Delete Brainstorm"}</button>
      </div>

      <div
        className="map"
        ref={mapRef}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onContextMenu={(e) => { e.preventDefault(); setMenu(null); }}
      >
        <div
          className="world"
          style={{ transform: `translate(${view.x}px, ${view.y}px) scale(${view.scale})` }}
        >
          <svg className="lines">
            {nodes.filter((n) => n.parentId).map((n) => {
              const p = nodes.find((x) => x.id === n.parentId);
              if (!p) return null;
              return (
                <line
                  key={n.id}
                  x1={p.x} y1={p.y} x2={n.x} y2={n.y}
                  stroke={colors[n.id]}
                  strokeWidth="2"
                  strokeDasharray="8 6"
                />
              );
            })}
          </svg>

          {nodes.map((n) => (
            <div
              key={n.id}
              className="bubble"
              style={{ left: n.x, top: n.y, background: colors[n.id] }}
              onPointerDown={(e) => { if (e.button === 0) dragId.current = n.id; }}
              onContextMenu={(e) => openMenu(e, n)}
            >
              <div className="bubble-text" data-value={n.text}>
                <textarea
                  rows={1}
                  value={n.text}
                  onChange={(e) => persist(patchNode(n.id, { text: e.target.value }))}
                  onPointerDown={stop}
                  onKeyDown={(e) => {
                    // Enter finishes typing, Shift+Enter starts a new line
                    if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    e.currentTarget.blur();
                    }
                  }}
                  ref={(el) => { inputRefs.current[n.id] = el; }}
                  placeholder="Idea..."
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      {menuNode && (
        <ul
          className="node-menu"
          role="menu"
          style={{
            left: Math.min(menu.x, window.innerWidth - 170),
            top: Math.min(menu.y, window.innerHeight - 130),
          }}
          onContextMenu={(e) => e.preventDefault()}
        >
          <li><button type="button" role="menuitem" onClick={() => editNode(menuNode)}>Edit</button></li>
          <li><button type="button" role="menuitem" onClick={() => addChild(menuNode)}>Add</button></li>
          <li><button type="button" role="menuitem" className="danger" onClick={() => removeNode(menuNode)}>Delete</button></li>
        </ul>
      )}

      {confirmBox && (
        <div className="confirm-backdrop" onClick={() => setConfirmBox(null)}>
          <div className="confirm-box" role="alertdialog" onClick={(e) => e.stopPropagation()}>
            <p>{confirmBox.message}</p>
            <div className="confirm-actions">
              <button type="button" onClick={() => setConfirmBox(null)}>Cancel</button>
              <button
                type="button"
                className="danger"
                onClick={() => {
                  confirmBox.onYes();
                  setConfirmBox(null);
                }}
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}