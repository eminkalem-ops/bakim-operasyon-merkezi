import { integer, real, sqliteTable, text } from "drizzle-orm/sqlite-core";

export const users = sqliteTable("users", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  name: text("name").notNull(),
  role: text("role").notNull().default("operator"),
  shift: text("shift").default("A"),
  active: integer("active", { mode: "boolean" }).notNull().default(true)
});
export const equipment = sqliteTable("equipment", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  code: text("code").notNull().unique(),
  name: text("name").notNull(),
  location: text("location").notNull(),
  criticality: text("criticality").notNull().default("Orta"),
  status: text("status").notNull().default("Aktif")
});
export const maintainers = sqliteTable("maintainers", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  name: text("name").notNull(),
  specialty: text("specialty").notNull(),
  pinHash: text("pin_hash").notNull(),
  active: integer("active", { mode: "boolean" }).notNull().default(true)
});
export const stockCards = sqliteTable("stock_cards", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  code: text("code").notNull().unique(),
  name: text("name").notNull(),
  unit: text("unit").notNull().default("Adet"),
  quantity: real("quantity").notNull().default(0),
  minimum: real("minimum").notNull().default(0)
});
export const maintenancePlans = sqliteTable("maintenance_plans", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  equipmentId: integer("equipment_id").notNull().references(() => equipment.id),
  title: text("title").notNull(),
  periodDays: integer("period_days").notNull(),
  estimatedMinutes: integer("estimated_minutes").notNull().default(60),
  instructions: text("instructions"),
  nextDueAt: text("next_due_at").notNull(),
  active: integer("active", { mode: "boolean" }).notNull().default(true)
});
export const workOrders = sqliteTable("work_orders", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  number: text("number").notNull().unique(),
  type: text("type").notNull(),
  source: text("source").notNull(),
  equipmentId: integer("equipment_id").notNull().references(() => equipment.id),
  planId: integer("plan_id").references(() => maintenancePlans.id),
  title: text("title").notNull(),
  description: text("description"),
  priority: text("priority").notNull().default("Normal"),
  status: text("status").notNull().default("Açık"),
  requestedBy: text("requested_by").notNull(),
  callAt: text("call_at"),
  interventionAt: text("intervention_at"),
  completedAt: text("completed_at"),
  responseMinutes: integer("response_minutes"),
  maintainerId: integer("maintainer_id").references(() => maintainers.id),
  resolution: text("resolution"),
  downtimeMinutes: integer("downtime_minutes").default(0),
  createdAt: text("created_at").notNull()
});
export const workOrderParts = sqliteTable("work_order_parts", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  workOrderId: integer("work_order_id").notNull().references(() => workOrders.id),
  stockCardId: integer("stock_card_id").notNull().references(() => stockCards.id),
  quantity: real("quantity").notNull()
});
export const attachments = sqliteTable("attachments", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  workOrderId: integer("work_order_id").notNull().references(() => workOrders.id),
  name: text("name").notNull(),
  path: text("path").notNull(),
  type: text("type").notNull()
});
export const autonomousTasks = sqliteTable("autonomous_tasks", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  equipmentId: integer("equipment_id").notNull().references(() => equipment.id),
  title: text("title").notNull(),
  shift: text("shift").notNull(),
  dueDate: text("due_date").notNull(),
  status: text("status").notNull().default("Bekliyor"),
  workOrderId: integer("work_order_id").references(() => workOrders.id),
  completedBy: text("completed_by")
});
