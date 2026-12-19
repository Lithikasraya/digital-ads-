import { createSupabaseAdminClient } from "./admin";
import { createSupabaseServerClient } from "./server";
import { isSupabaseAdminConfigured, isSupabaseConfigured } from "./config";

export interface TableColumnIssue {
  table: string;
  columns: string[];
}

export interface TablePermissionIssue {
  table: string;
  code: string;
  message: string;
}

export type SupabaseReadinessStatus =
  | "not_configured"
  | "ready"
  | "permission_denied"
  | "partial_schema"
  | "uninitialized"
  | "error";

export interface SupabaseReadinessReport {
  status: SupabaseReadinessStatus;
  existingTables: string[];
  missingTables: string[];
  missingColumns: TableColumnIssue[];
  permissionErrors: TablePermissionIssue[];
  summaryMessage: string;
  errorMessage?: string;
}

/**
 * Exact table/column contract required by the Digital Ads Two-Portal application.
 */
export const REQUIRED_SCHEMA: Record<string, string[]> = {
  roles: ["key", "name", "description", "permissions", "created_at"],
  departments: ["key", "name", "description", "is_active", "created_at"],
  profiles: [
    "id",
    "email",
    "full_name",
    "avatar_url",
    "role_key",
    "department_key",
    "is_approved",
    "is_active",
    "invited_by",
    "last_login_at",
    "created_at",
    "updated_at",
  ],
  user_departments: ["id", "user_id", "department_key", "created_at"],
  approved_users_invitations: [
    "id",
    "email",
    "full_name",
    "role_key",
    "department_key",
    "client_id",
    "invited_by",
    "status",
    "invite_token",
    "expires_at",
    "created_at",
  ],
  services: ["id", "department_key", "name", "description", "is_enabled", "sort_order"],
  clients: [
    "id",
    "business_name",
    "contact_person",
    "email",
    "phone",
    "address",
    "website",
    "logo_url",
    "brand_assets",
    "reference_files",
    "requirements",
    "additional_instructions",
    "deadline",
    "priority",
    "publication_status",
    "published_at",
    "responsible_art_director_id",
    "art_director_claimed_at",
    "created_by",
    "is_active",
    "created_at",
    "updated_at",
  ],
  client_members: ["id", "client_id", "user_id", "access_role", "created_at"],
  projects: [
    "id",
    "client_id",
    "parent_project_id",
    "campaign_number",
    "is_repeat_campaign",
    "reused_context",
    "title",
    "description",
    "requirements",
    "additional_instructions",
    "priority",
    "status",
    "publication_status",
    "published_at",
    "work_published_at",
    "responsible_art_director_id",
    "art_director_claimed_at",
    "progress",
    "deadline",
    "owner_id",
    "claimed_at",
    "created_by",
    "blocking_reason",
    "last_activity_at",
    "created_at",
    "updated_at",
  ],
  project_services: ["id", "project_id", "service_id"],
  project_members: ["id", "project_id", "user_id", "member_role", "added_by", "created_at"],
  project_departments: [
    "id",
    "project_id",
    "client_id",
    "department_key",
    "instructions",
    "expected_deliverables",
    "deadline",
    "service_ids",
    "is_published",
    "published_at",
    "created_at",
    "updated_at",
  ],
  work_items: [
    "id",
    "project_id",
    "client_id",
    "department_key",
    "title",
    "instructions",
    "expected_deliverables",
    "service_ids",
    "priority",
    "deadline",
    "status",
    "progress",
    "owner_id",
    "claimed_at",
    "blocking_reason",
    "is_published",
    "published_at",
    "last_activity_at",
    "created_at",
    "updated_at",
  ],
  work_collaborators: ["id", "work_item_id", "project_id", "user_id", "added_by", "created_at"],
  tasks: ["id", "project_id", "work_item_id", "title", "status", "assigned_to", "due_date"],
  assets: [
    "id",
    "project_id",
    "client_id",
    "work_item_id",
    "department_key",
    "title",
    "category",
    "storage_path",
    "is_client_visible",
  ],
  prompts: [
    "id",
    "project_id",
    "work_item_id",
    "department_key",
    "title",
    "prompt_text",
    "ai_tool",
  ],
  deliverables: [
    "id",
    "project_id",
    "work_item_id",
    "department_key",
    "title",
    "current_version_id",
    "status",
  ],
  deliverable_versions: [
    "id",
    "deliverable_id",
    "project_id",
    "work_item_id",
    "version_number",
    "file_url",
    "external_url",
    "notes",
  ],
  comments: ["id", "project_id", "deliverable_id", "work_item_id", "author_id", "body", "is_internal"],
  reviews: ["id", "project_id", "deliverable_id", "work_item_id", "reviewer_id", "decision"],
  approvals: ["id", "project_id", "deliverable_id", "work_item_id", "stage", "actor_id", "decision"],
  reports: [
    "id",
    "project_id",
    "client_id",
    "work_item_id",
    "department_key",
    "title",
    "platform",
    "metrics",
    "is_client_visible",
  ],
  notifications: ["id", "user_id", "project_id", "work_item_id", "title", "message", "type", "is_read"],
  activity_logs: [
    "id",
    "project_id",
    "client_id",
    "work_item_id",
    "department_key",
    "actor_id",
    "actor_name",
    "action",
  ],
};

const CORE_ACCESS_CHECK_TABLES: Array<{ table: string; probeColumn: string }> = [
  { table: "profiles", probeColumn: "id" },
  { table: "roles", probeColumn: "key" },
  { table: "departments", probeColumn: "key" },
  { table: "clients", probeColumn: "id" },
  { table: "projects", probeColumn: "id" },
  { table: "work_items", probeColumn: "id" },
];

interface OpenApiSpec {
  definitions?: Record<string, { properties?: Record<string, unknown> }>;
}

export async function checkSupabaseReadiness(): Promise<SupabaseReadinessReport> {
  if (!isSupabaseConfigured()) {
    return {
      status: "not_configured",
      existingTables: [],
      missingTables: Object.keys(REQUIRED_SCHEMA),
      missingColumns: [],
      permissionErrors: [],
      summaryMessage: "Supabase environment variables are not configured.",
    };
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
  const inspectKey = isSupabaseAdminConfigured() && serviceKey ? serviceKey : anonKey;

  const existingTables: string[] = [];
  const missingTables: string[] = [];
  const missingColumns: TableColumnIssue[] = [];
  const permissionErrors: TablePermissionIssue[] = [];

  try {
    // 1. Inspect PostgREST OpenAPI definitions to compare actual vs required tables & columns
    const specRes = await fetch(`${url.replace(/\/$/, "")}/rest/v1/`, {
      headers: {
        apikey: inspectKey,
        Authorization: `Bearer ${inspectKey}`,
      },
      cache: "no-store",
    });

    if (specRes.ok) {
      const spec = (await specRes.json()) as OpenApiSpec;
      const defs = spec.definitions ?? {};

      for (const [table, requiredCols] of Object.entries(REQUIRED_SCHEMA)) {
        const def = defs[table];
        if (!def) {
          missingTables.push(table);
          continue;
        }
        existingTables.push(table);
        const actualCols = new Set(Object.keys(def.properties ?? {}));
        const missing = requiredCols.filter((c) => !actualCols.has(c));
        if (missing.length > 0) {
          missingColumns.push({ table, columns: missing });
        }
      }
    }

    // 2. Verify live table read permissions using the admin client (or server client fallback)
    const client = createSupabaseAdminClient() ?? (await createSupabaseServerClient());
    if (client) {
      const checkTargets = CORE_ACCESS_CHECK_TABLES.filter(
        (t) => existingTables.length === 0 || existingTables.includes(t.table)
      );

      const results = await Promise.all(
        checkTargets.map(async ({ table, probeColumn }) => {
          const { error } = await client.from(table).select(probeColumn).limit(1);
          return { table, error };
        })
      );

      for (const { table, error } of results) {
        if (!error) continue;
        if (error.code === "42501") {
          permissionErrors.push({
            table,
            code: error.code,
            message: error.message,
          });
        } else if (error.code === "PGRST205" && !missingTables.includes(table)) {
          missingTables.push(table);
        }
      }
    }

    const totalRequired = Object.keys(REQUIRED_SCHEMA).length;

    if (existingTables.length === 0 && missingTables.length === totalRequired) {
      return {
        status: "uninitialized",
        existingTables,
        missingTables,
        missingColumns,
        permissionErrors,
        summaryMessage:
          "No required Digital Ads tables were found in the public schema. Run supabase/migrations/0007_incremental_safe_setup.sql to initialize the database safely.",
      };
    }

    if (permissionErrors.length > 0) {
      const hasSchemaGaps = missingTables.length > 0 || missingColumns.length > 0;
      return {
        status: "permission_denied",
        existingTables,
        missingTables,
        missingColumns,
        permissionErrors,
        summaryMessage: hasSchemaGaps
          ? "Core tables exist, but database permissions (error 42501) block reads and some schema tables/columns are missing. Run supabase/migrations/0007_incremental_safe_setup.sql in the Supabase SQL Editor."
          : "All required tables exist, but database permissions (error 42501) block access. Apply the GRANT and RLS section of supabase/migrations/0007_incremental_safe_setup.sql.",
      };
    }

    if (missingTables.length > 0 || missingColumns.length > 0) {
      return {
        status: "partial_schema",
        existingTables,
        missingTables,
        missingColumns,
        permissionErrors,
        summaryMessage:
          "Partial schema detected. Existing tables and profiles are preserved — run supabase/migrations/0007_incremental_safe_setup.sql to add the missing tables and columns safely.",
      };
    }

    return {
      status: "ready",
      existingTables,
      missingTables: [],
      missingColumns: [],
      permissionErrors: [],
      summaryMessage: "Supabase schema and permissions are ready.",
    };
  } catch (err) {
    return {
      status: "error",
      existingTables,
      missingTables,
      missingColumns,
      permissionErrors,
      summaryMessage: "Unable to inspect Supabase schema readiness.",
      errorMessage: err instanceof Error ? err.message : "Unknown error",
    };
  }
}
