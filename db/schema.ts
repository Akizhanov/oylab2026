import {sqliteTable,text,integer} from "drizzle-orm/sqlite-core";
export const school=sqliteTable("school",{id:integer("id").primaryKey(),data:text("data").notNull(),rev:integer("rev").notNull()})
