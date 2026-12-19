import { pgTable, uuid, text, timestamp, integer, numeric, boolean, uniqueIndex, index, pgEnum } from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
export const importStatus = pgEnum("import_status", ["completed", "completed_with_errors"]);
export const workspaceRole = pgEnum("workspace_role", ["owner", "member"]);
export const users = pgTable("users", {
  id: uuid("id").defaultRandom().primaryKey(),
  email: text("email").notNull().unique(),
  name: text("name").notNull(),
  passwordHash: text("password_hash").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});
export const workspaces = pgTable("workspaces", {
  id: uuid("id").defaultRandom().primaryKey(),
  name: text("name").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});
export const workspaceMembers = pgTable("workspace_members", {
  workspaceId: uuid("workspace_id").notNull().references(() => workspaces.id, { onDelete: "cascade" }),
  userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  role: workspaceRole("role").notNull().default("member"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
}, (table) => [uniqueIndex("workspace_members_pk").on(table.workspaceId, table.userId), uniqueIndex("workspace_one_owner_uidx").on(table.workspaceId).where(sql`${table.role} = 'owner'`), index("workspace_members_user_idx").on(table.userId)]);
export const loginAttempts = pgTable("login_attempts", {
  id: uuid("id").defaultRandom().primaryKey(),
  emailHash: text("email_hash").notNull(),
  ipHash: text("ip_hash").notNull(),
  attemptedAt: timestamp("attempted_at", { withTimezone: true }).defaultNow().notNull(),
}, (table) => [index("login_attempts_email_time_idx").on(table.emailHash, table.attemptedAt), index("login_attempts_ip_time_idx").on(table.ipHash, table.attemptedAt)]);
export const imports = pgTable("imports", {
  id: uuid("id").defaultRandom().primaryKey(),
  workspaceId: uuid("workspace_id").notNull().references(() => workspaces.id, { onDelete: "cascade" }),
  filename: text("filename").notNull(), status: importStatus("status").notNull(),
  isSynthetic: boolean("is_synthetic").notNull().default(false),
  recordCount: integer("record_count").notNull().default(0), duplicateCount: integer("duplicate_count").notNull().default(0),
  rejectedCount: integer("rejected_count").notNull().default(0), createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
}, (table) => [index("imports_workspace_created_idx").on(table.workspaceId, table.createdAt)]);
export const usageEvents = pgTable("usage_events", {
  id: uuid("id").defaultRandom().primaryKey(),
  workspaceId: uuid("workspace_id").notNull().references(() => workspaces.id, { onDelete: "cascade" }),
  importId: uuid("import_id").notNull().references(() => imports.id, { onDelete: "cascade" }),
  occurredAt: timestamp("occurred_at", { withTimezone: true }).notNull(), userId: text("user_id"), team: text("team"),
  provider: text("provider").notNull(), model: text("model").notNull(), promptTokens: integer("prompt_tokens").notNull(),
  completionTokens: integer("completion_tokens").notNull(), totalTokens: integer("total_tokens").notNull(),
  cost: numeric("cost", { precision: 14, scale: 6 }).notNull(), dedupeKey: text("dedupe_key").notNull(),
  source: text("source").notNull().default("csv"), createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
}, (table) => [uniqueIndex("usage_events_workspace_dedupe_uidx").on(table.workspaceId, table.dedupeKey), index("usage_events_workspace_time_idx").on(table.workspaceId, table.occurredAt)]);
