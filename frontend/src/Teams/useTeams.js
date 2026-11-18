import { useCallback, useEffect, useState } from "react";
import { supabase } from "../supabaseClient.js";
import { useAuth } from "../Auth/useAuth.js";

export function useTeams() {
  const { user } = useAuth();
  const [teams, setTeams] = useState([]);   // each team has a members list
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const reload = useCallback(async () => {
    if (!user) return;
    const [teamsRes, membersRes] = await Promise.all([
      supabase
        .from("Teams")
        .select("id, name, owner_id, created_at")
        .order("created_at", { ascending: false }),
      supabase
        .from("Team_Members")
        .select("id, team_id, user_id, name, email, role"),
    ]);
    const failure = teamsRes.error || membersRes.error;
    if (failure) {
      setError(failure.message);
    } else {
      setTeams(
        teamsRes.data.map((t) => ({
          ...t,
          members: membersRes.data.filter((m) => m.team_id === t.id),
        }))
      );
    }
    setLoading(false);
  }, [user]);

  useEffect(() => {
    reload();
  }, [reload]);

  const createTeam = async (name) => {
    setError("");
    const { error } = await supabase.from("Teams").insert({ name: name.trim() });
    if (error) { setError(error.message); return false; }
    await reload();
    return true;
  };

  const renameTeam = async (teamId, name) => {
    setError("");
    const { data, error } = await supabase
      .from("Teams").update({ name: name.trim() }).eq("id", teamId).select("id");
    if (error) { setError(error.message); return false; }
    if (data.length === 0) { setError("Only the owner can rename a team."); return false; }
    await reload();
    return true;
  };

  const deleteTeam = async (teamId) => {
    setError("");
    const { data, error } = await supabase
      .from("Teams").delete().eq("id", teamId).select("id");
    if (error) { setError(error.message); return false; }
    if (data.length === 0) { setError("Only the owner can delete a team."); return false; }
    await reload();
    return true;
  };

  // The owner adds a person who already has an account, by email
  const addMember = async (teamId, email) => {
    setError("");
    const { error } = await supabase.rpc("add_team_member", {
      p_team_id: teamId,
      p_email: email,
    });
    if (error) { setError(error.message); return false; }
    await reload();
    return true;
  };
    // The owner invites someone using the invite code from their Account page
  const addMemberByCode = async (teamId, code) => {
    setError("");
    const { error } = await supabase.rpc("add_team_member_by_code", {
      p_team_id: teamId,
      p_code: code,
    });
    if (error) { setError(error.message); return false; }
    await reload();
    return true;
  };
  
  // The owner removes someone
  const removeMember = async (memberId) => {
    setError("");
    const { data, error } = await supabase
      .from("Team_Members").delete().eq("id", memberId).select("id");
    if (error) { setError(error.message); return false; }
    if (data.length === 0) { setError("Could not remove that member."); return false; }
    await reload();
    return true;
  };

  // A member leaves a team
  const leaveTeam = async (teamId) => {
    setError("");
    const { error } = await supabase
      .from("Team_Members").delete().eq("team_id", teamId).eq("user_id", user.id);
    if (error) { setError(error.message); return false; }
    await reload();
    return true;
  };

  return {
    teams, loading, error,
    createTeam, renameTeam, deleteTeam,
    addMember, addMemberByCode, removeMember, leaveTeam,
  };
}