import { sqliteTable, text, integer, uniqueIndex } from "drizzle-orm/sqlite-core";
export const events = sqliteTable("events", {
 id: integer("id").primaryKey(), owner: text("owner").notNull(), name: text("name").notNull(), date: text("date").notNull(), budget: text("budget").notNull(), note: text("note").notNull(), invite: text("invite").notNull(), status: text("status").notNull(), drawId: text("draw_id"),
});
export const participants = sqliteTable("participants", {
 id: text("id").primaryKey(), name: text("name").notNull(), parent: text("parent").notNull(), email: text("email").notNull(), normalized: text("normalized").notNull(), wish: text("wish").notNull(), created: text("created").notNull(), encrypted: text("encrypted"), delivery: text("delivery").notNull().default("pending")
},t=>[uniqueIndex("unique_child_email").on(t.normalized,t.email)]);
