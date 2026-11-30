import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { assertAdmin } from "./license-admin";
import { KEY_FORMAT, normalizeLicense } from "./license";

export type LicenseRecord = {
  id: string;
  code: string;
  status: string;
  issued_email: string | null;
  issued_to: string | null;
  note: string | null;
  created_at: string;
  revoked_at: string | null;
};

export const validateLicense = createServerFn({ method: "POST" })
  .inputValidator((input: { code: string }) => z.object({ code: z.string().trim().max(32) }).parse(input))
  .handler(async ({ data }) => {
    const code = normalizeLicense(data.code);
    if (!KEY_FORMAT.test(code)) return { status: "format" as const };

    // Public callers receive only a validation result, never the license table.
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: license, error } = await supabaseAdmin
      .from("license_codes")
      .select("status")
      .eq("code", code)
      .maybeSingle();

    if (error) throw new Error("License validation is temporarily unavailable");
    if (!license) return { status: "invalid" as const };
    if (license.status === "revoked") return { status: "revoked" as const };
    return { status: "ok" as const };
  });

export const getAdminAccess = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase.rpc("has_role", { _user_id: context.userId, _role: "admin" });
    if (error) throw new Error("Could not verify admin access");
    return { isAdmin: data === true };
  });

export const listLicenses = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { search: string }) => z.object({ search: z.string().trim().max(80) }).parse(input))
  .handler(async ({ data, context }) => {
    const { data: isAdmin, error: roleError } = await context.supabase.rpc("has_role", { _user_id: context.userId, _role: "admin" });
    if (roleError) throw new Error("Could not verify admin access");
    assertAdmin(isAdmin === true);

    let query = context.supabase
      .from("license_codes")
      .select("id, code, status, issued_email, issued_to, note, created_at, revoked_at")
      .order("created_at", { ascending: false })
      .limit(200);
    const search = data.search.replace(/[\\%_]/g, "");
    if (search) query = query.ilike("code", `%${search}%`);

    const { data: licenses, error } = await query;
    if (error) throw new Error("Could not load license codes");
    return licenses as LicenseRecord[];
  });

function newLicenseCode(): string {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const random = crypto.getRandomValues(new Uint32Array(8));
  let code = "IMP-";
  for (let i = 0; i < 8; i++) {
    code += alphabet[random[i]! % alphabet.length];
    if (i === 3) code += "-";
  }
  return code;
}

export const issueLicenses = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { quantity: number; email?: string; note?: string }) => z.object({
    quantity: z.number().int().min(1).max(20),
    email: z.string().trim().email().max(254).optional(),
    note: z.string().trim().max(200).optional(),
  }).parse(input))
  .handler(async ({ data, context }) => {
    const { data: isAdmin, error: roleError } = await context.supabase.rpc("has_role", { _user_id: context.userId, _role: "admin" });
    if (roleError) throw new Error("Could not verify admin access");
    assertAdmin(isAdmin === true);

    const codes = new Set<string>();
    while (codes.size < data.quantity) codes.add(newLicenseCode());
    const rows = [...codes].map((code) => ({
      code,
      created_by: context.userId,
      issued_email: data.email ?? null,
      note: data.note ?? null,
    }));
    const { data: issued, error } = await context.supabase
      .from("license_codes")
      .insert(rows)
      .select("id, code, status, issued_email, issued_to, note, created_at, revoked_at");
    if (error) throw new Error("Could not issue license codes");
    return issued as LicenseRecord[];
  });

export const revokeLicense = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { id: string }) => z.object({ id: z.string().uuid() }).parse(input))
  .handler(async ({ data, context }) => {
    const { data: isAdmin, error: roleError } = await context.supabase.rpc("has_role", { _user_id: context.userId, _role: "admin" });
    if (roleError) throw new Error("Could not verify admin access");
    assertAdmin(isAdmin === true);

    const { data: revoked, error } = await context.supabase
      .from("license_codes")
      .update({ status: "revoked", revoked_at: new Date().toISOString() })
      .eq("id", data.id)
      .eq("status", "active")
      .select("id, code, status, issued_email, issued_to, note, created_at, revoked_at")
      .maybeSingle();
    if (error) throw new Error("Could not revoke this license");
    if (!revoked) throw new Error("License not found or already revoked");
    return revoked as LicenseRecord;
  });
