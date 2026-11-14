import { useEffect, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { usePlans } from "../Plans/usePlans.js";
import "./brainstorm.css";

const HUES = [20, 210, 140, 280, 350, 180];

function rootOf(node, nodes) {
  while (node.parentId) node = nodes.find((n) => n.id === node.parentId);
  return node;
}

function depthOf(node, nodes) {
  let depth = 0;
  while (node.parentId) {
    node = nodes.find((n) => n.id === node.parentId);
    depth++;
  }
  return depth;
}

const colorFor = (node, nodes) =>
  `hsl(${rootOf(node, nodes).hue} 60% ${Math.min(28 + depthOf(node, nodes) * 12, 80)}%)`;

export default function Brainstorm() {
  // ---- all hooks first ----
  const { planId } = useParams();
  const { plans, loading, updatePlanValue } = usePlans();
  const plan = plans.find((p) => p.id === planId);

  const [view, setView] = useState({ x: 400, y: 300, scale: 1 });
  const mapRef = useRef(null);
  const dragId = useRef(null);
  const last = useRef({ x: 0, y: 0 });


// ...after the useRef lines, before the early return:
  useEffect(() => {
    const rect = mapRef.current?.getBoundingClientRect();
    if (rect) setView((v) => ({ ...v, x: rect.width / 2, y: rect.height / 2 }));
  }, [plan?.id]);
  // ---- early return only after the hooks ----
  if (loading) return <p>Loading...</p>;
  if (!plan) {
    return <p>Plan not found. <Link to="/plans">Go back to plans</Link></p>;
  }

  // ---- data ----
  const nodes = plan.values.brainstormNodes ?? [
    { id: "root", parentId: null, text: plan.values.brainstorm ?? "", x: 0, y: 0, hue: HUES[0] },
  ];

  const saveNodes = (next) => updatePlanValue(plan.id, "brainstormNodes", next);

  const updateNode = (id, patch) =>
    saveNodes(nodes.map((n) => (n.id === id ? { ...n, ...patch } : n)));

  const addChild = (parent) => {
    const angle = nodes.filter((n) => n.parentId === parent.id).length * 0.9;
    saveNodes([
      ...nodes,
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
    const rootCount = nodes.filter((n) => !n.parentId).length;
    saveNodes([
      ...nodes,
      { id: crypto.randomUUID(), parentId: null, text: "", x, y, hue: HUES[rootCount % HUES.length] },
    ]);
  };

  const removeNode = (node) => {
    if (!node.parentId && !window.confirm("Delete this brainstorm and everything in it?")) return;
    const doomed = new Set([node.id]);
    let grew = true;
    while (grew) {
      grew = false;
      nodes.forEach((n) => {
        if (!doomed.has(n.id) && doomed.has(n.parentId)) {
          doomed.add(n.id);
          grew = true;
        }
      });
    }
    saveNodes(nodes.filter((n) => !doomed.has(n.id)));
  };

  // ---- zoom and drag ----
  const onWheel = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const cx = e.clientX - rect.left;
    const cy = e.clientY - rect.top;
    setView((v) => {
      const scale = Math.min(3, Math.max(0.2, v.scale * (e.deltaY < 0 ? 1.1 : 0.9)));
      const k = scale / v.scale;
      return { scale, x: cx - (cx - v.x) * k, y: cy - (cy - v.y) * k };
    });
  };

  const onPointerDown = (e) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    last.current = { x: e.clientX, y: e.clientY };
  };

  const onPointerMove = (e) => {
    if (!e.buttons) return;
    const dx = e.clientX - last.current.x;
    const dy = e.clientY - last.current.y;
    last.current = { x: e.clientX, y: e.clientY };

    if (dragId.current) {
      const node = nodes.find((n) => n.id === dragId.current);
      updateNode(node.id, { x: node.x + dx / view.scale, y: node.y + dy / view.scale });
    } else {
      setView((v) => ({ ...v, x: v.x + dx, y: v.y + dy }));
    }
  };

  const stop = (e) => e.stopPropagation();

  // ---- one parent element ----
  return (
    <section className="brainstorm-page">
      <Link to="/plans">← Back to Plans</Link>

      <div className="brainstorm-bar">
        <label>
          <span>Brainstorm Title: </span>
          <input
            value={plan.values.brainstorm ?? ""}
            onChange={(e) => updatePlanValue(plan.id, "brainstorm", e.target.value)}
          />
        </label>
        <button type="button" onClick={addRoot}>New brainstorm</button>
      </div>

      <div
        className="map"
        ref={mapRef}
        onWheel={onWheel}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={() => (dragId.current = null)}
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
                  stroke={colorFor(n, nodes)}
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
              style={{ left: n.x, top: n.y, background: colorFor(n, nodes) }}
              onPointerDown={() => (dragId.current = n.id)}
            >
              <input
                value={n.text}
                onChange={(e) => updateNode(n.id, { text: e.target.value })}
                onPointerDown={stop}
                placeholder="Idea..."
              />
              <button type="button" onPointerDown={stop} onClick={() => addChild(n)}>+</button>
              <button type="button" className="del" onPointerDown={stop} onClick={() => removeNode(n)}>×</button>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
