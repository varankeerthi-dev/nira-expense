import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";

export interface Project {
  id: string;
  name: string;
  emoji: string;
  color: string | null;
  user_id: string;
  created_at: string;
  member_count?: number;
  total_spent?: number;
}

export function useRealtimeProjects() {
  const { user } = useAuth();
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchProjects = useCallback(async () => {
    if (!user) {
      setProjects([]);
      setLoading(false);
      return;
    }

    // Fetch projects the user owns or is a member of
    const { data: memberData } = await supabase
      .from("project_members")
      .select("project_id")
      .eq("user_id", user.id);

    const projectIds = memberData?.map((m) => m.project_id) || [];

    // Also fetch user's own projects (in case trigger didn't fire for old ones)
    const { data: ownProjects } = await supabase
      .from("user_projects")
      .select("id")
      .eq("user_id", user.id);

    const ownIds = ownProjects?.map((p) => p.id) || [];
    const allIds = [...new Set([...projectIds, ...ownIds])];

    if (allIds.length === 0) {
      setProjects([]);
      setLoading(false);
      return;
    }

    const { data: projectsData } = await supabase
      .from("user_projects")
      .select("*")
      .in("id", allIds)
      .order("created_at", { ascending: false });

    if (!projectsData) {
      setProjects([]);
      setLoading(false);
      return;
    }

    // Get member counts
    const { data: allMembers } = await supabase
      .from("project_members")
      .select("project_id")
      .in("project_id", allIds);

    const memberCounts = new Map<string, number>();
    (allMembers || []).forEach((m) => {
      memberCounts.set(m.project_id, (memberCounts.get(m.project_id) || 0) + 1);
    });

    // Get total spent per project
    const { data: txnData } = await supabase
      .from("transactions")
      .select("project_id, amount")
      .in("project_id", allIds)
      .eq("type", "expense");

    const spentMap = new Map<string, number>();
    (txnData || []).forEach((t) => {
      if (t.project_id) {
        spentMap.set(t.project_id, (spentMap.get(t.project_id) || 0) + t.amount);
      }
    });

    const enriched: Project[] = projectsData.map((p) => ({
      ...p,
      member_count: memberCounts.get(p.id) || 1,
      total_spent: spentMap.get(p.id) || 0,
    }));

    setProjects(enriched);
    setLoading(false);
  }, [user]);

  useEffect(() => {
    fetchProjects();
  }, [fetchProjects]);

  // Realtime for project_members changes
  useEffect(() => {
    if (!user) return;

    const channel = supabase
      .channel("projects-realtime")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "project_members" },
        () => fetchProjects()
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "user_projects" },
        () => fetchProjects()
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user, fetchProjects]);

  return { projects, loading, refetch: fetchProjects };
}
