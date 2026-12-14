import { getSql } from "@/lib/db";

/**
 * Who may edit app-wide content (the lesson bank, field notes, sponsor cards)
 * and read app-wide bug reports.
 *
 * Any learner can open a workspace and become its owner, so a workspace role
 * alone must not unlock content every learner sees. Access goes to:
 *
 * 1. the emails in AXIOM_CONTENT_ADMINS (comma separated), when it is set, or
 * 2. otherwise, the owners and admins of the oldest workspace, which is the
 *    one the app's operator opened first.
 */
export function contentAdminEmails(raw = process.env.AXIOM_CONTENT_ADMINS) {
  return (raw ?? "")
    .split(",")
    .map((item) => item.trim().toLowerCase())
    .filter((item) => item.includes("@"));
}

export async function isContentAdmin(userId: string) {
  const sql = await getSql();
  const allow = contentAdminEmails();
  if (allow.length > 0) {
    const rows = await sql<{ email: string }>`select email from "user" where id = ${userId} limit 1`;
    const email = rows[0]?.email?.trim().toLowerCase() ?? "";
    return email !== "" && allow.includes(email);
  }
  const rows = await sql<{ role: string }>`
    select m.role
    from org_members m
    where m.user_id = ${userId}
      and m.role in ('owner', 'admin')
      and m.org_id = (select id from organizations order by created_at asc, id asc limit 1)
    limit 1
  `;
  return rows.length > 0;
}

export async function requireContentAdmin(userId: string, message = "Only the app's content admins can do this") {
  if (!(await isContentAdmin(userId))) throw new Error(message);
}
