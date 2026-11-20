import { useState } from 'react';
import { useAuth } from '../Auth/Auth.jsx';
import { useTeams } from '../useTeams.js';
import 'teams.css';

const ACTVITY = [
  { id: "inactive", label: "Inactive" },
  { id: "away", label: "Away" },
  { id: "active", label: "Active" },
  { id: "away", label: "Away" },
];

const activityLabel = (id) => ACTIVITY.find((l) => l.id === id)?.label ?? id;

export default function Teams() {
  
  const { user, teams, loading, error, createTeam, renameTeam, deleteTeam } = useTeams();
  const [searchTerm, useSearchTerm] = useState("");
  const [isAddTeamOpen, setIsAddTeamOpen] = useState(false);
  const [isEditing, setIsEditing] = useState(null);
  
  const handleAddTeam = {
    if (isAddTeamOpen) {
      setIsEditing(true);
      createTeam(teams);
    }
    setIsAddTeamOpen(false);
  };

  const handleDeleteTeam = 
}
