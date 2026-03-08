import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const authHeader = req.headers.get("Authorization");

    if (!authHeader?.startsWith("Bearer ")) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const token = authHeader.replace("Bearer ", "");
    const userClient = createClient(supabaseUrl, Deno.env.get("SUPABASE_ANON_KEY")!, {
      global: { headers: { Authorization: authHeader } },
    });

    const { data, error: claimsError } = await userClient.auth.getClaims(token);
    if (claimsError || !data?.claims) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const userId = data.claims.sub;

    const { backup_id } = await req.json();
    if (!backup_id) {
      return new Response(JSON.stringify({ error: "backup_id required" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const adminClient = createClient(supabaseUrl, supabaseServiceKey);

    // Get backup record
    const { data: backup, error: backupError } = await adminClient
      .from("backups")
      .select("*")
      .eq("id", backup_id)
      .eq("user_id", userId)
      .single();

    if (backupError || !backup) {
      return new Response(JSON.stringify({ error: "Backup not found" }), {
        status: 404,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Download backup file
    const { data: fileData, error: downloadError } = await adminClient.storage
      .from("backups")
      .download(backup.storage_path);

    if (downloadError || !fileData) {
      throw new Error(`Download failed: ${downloadError?.message}`);
    }

    const backupContent = JSON.parse(await fileData.text());
    const { transactions, notes, projects } = backupContent.data;

    // Restore data - upsert to avoid duplicates
    const results: Record<string, any> = {};

    if (projects?.length) {
      const { error } = await adminClient
        .from("user_projects")
        .upsert(projects.map((p: any) => ({ ...p, user_id: userId })), { onConflict: "id" });
      results.projects = { count: projects.length, error: error?.message };
    }

    if (transactions?.length) {
      const { error } = await adminClient
        .from("transactions")
        .upsert(transactions.map((t: any) => ({ ...t, user_id: userId })), { onConflict: "id" });
      results.transactions = { count: transactions.length, error: error?.message };
    }

    if (notes?.length) {
      const { error } = await adminClient
        .from("notes")
        .upsert(notes.map((n: any) => ({ ...n, user_id: userId })), { onConflict: "id" });
      results.notes = { count: notes.length, error: error?.message };
    }

    return new Response(JSON.stringify({ success: true, results }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error) {
    console.error("Restore error:", error);
    return new Response(JSON.stringify({ error: error.message }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
