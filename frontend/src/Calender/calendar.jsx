import { useState } from 'react';
import { useCalendar } from "../useCalendar.js";
import "../calendar.css";

const IMPORTANCE_LEVELS = [
  { id: "low", label: "Not important" },
  { id: "medium", label: "Slightly important" },
  { id: "high", label: "Very important" },
];

export default function Calendar() {
  const [month, setMonth] = useState(() => new Date());
  const [view, setView] = useState("team");
  const [searchTerm, setSearchTerm] = useState("");
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState(null);
  
  const rangeStart = new Date(month.getFullYear(), month.getMonth(), 1).toISOString();
  const rangeEnd = new Date(month.getFullYear(), month.getMonth() + 1, 1).toISOString();

  const { events, loading, error, addEvent, upateEvent, deleteEvent } = 
    useCalendar(rangeStart, rangeEnd);

  const personalEvents = events.filter((e) => !e.team_id);
  const teamEvents = events.filter((e) => e.team_id);
  const normalizedSearch = searchTerm.trim().toLowerCase();
  const visibleEvents = (view === "mine" ? personalEvents : teamEvents).filter((e) => 
    `${e.title} ${e.description} ${e.loaction}`.toLowerCase().includes(normalizedSearch)
  );

  const closeForm = () => {
    setIsFormOpen(false);
    setEditingEvent(null);
  };
  const handleSave = async (values) => {
    const ok = editingEvent
      ? await PaymentRequestUpdateEvent(editingEvent.id, values)
      : await addEvent(values);
    if (ok) closeForm();
  };
  const handleEdit = (even) => {
    setEditingEvent(event);
    setIsFormOpen(true);
  };
  const handleDelete = (event) => {
    if (!window.confirm(`Delete "${event.title}"? This cant be undone.`)) return;
    deleteEvent(event.id);
  };

  
}