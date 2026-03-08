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
    const userEmail = data.claims.email;

    // Admin client for data export
    const adminClient = createClient(supabaseUrl, supabaseServiceKey);

    const { backup_type = "manual" } = await req.json().catch(() => ({}));

    // Fetch all user data
    const [transactionsRes, notesRes, projectsRes, profileRes] = await Promise.all([
      adminClient.from("transactions").select("*").eq("user_id", userId),
      adminClient.from("notes").select("*").eq("user_id", userId),
      adminClient.from("user_projects").select("*").eq("user_id", userId),
      adminClient.from("profiles").select("*").eq("user_id", userId).single(),
    ]);

    const backupData = {
      version: 1,
      created_at: new Date().toISOString(),
      user_email: userEmail,
      data: {
        transactions: transactionsRes.data || [],
        notes: notesRes.data || [],
        projects: projectsRes.data || [],
        profile: profileRes.data || null,
      },
    };

    const backupJson = JSON.stringify(backupData, null, 2);
    const backupBytes = new TextEncoder().encode(backupJson);
    const fileName = `${userId}/backup-${new Date().toISOString().replace(/[:.]/g, "-")}.json`;

    // Upload to storage
    const { error: uploadError } = await adminClient.storage
      .from("backups")
      .upload(fileName, backupBytes, {
        contentType: "application/json",
        upsert: false,
      });

    if (uploadError) {
      throw new Error(`Upload failed: ${uploadError.message}`);
    }

    // Record backup in table
    const { data: backup, error: insertError } = await adminClient
      .from("backups")
      .insert({
        user_id: userId,
        backup_type,
        storage_path: fileName,
        size_bytes: backupBytes.length,
        status: "completed",
        completed_at: new Date().toISOString(),
      })
      .select()
      .single();

    if (insertError) {
      throw new Error(`Record failed: ${insertError.message}`);
    }

    // Update profile last backup timestamp
    await adminClient
      .from("profiles")
      .update({ last_backup_at: new Date().toISOString() })
      .eq("user_id", userId);

    return new Response(JSON.stringify({ success: true, backup }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error) {
    console.error("Backup error:", error);
    return new Response(JSON.stringify({ error: error.message }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
