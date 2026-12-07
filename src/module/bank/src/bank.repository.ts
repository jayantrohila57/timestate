import { bank, type Database } from "@timestate/packages-db";
import { eq } from "drizzle-orm";

export type BankRow = typeof bank.$inferSelect;

export type NewBankRow = {
  id: string;
  name: string;
  ownerId: string;
};

export const bankRepository = {
  async insert(database: Database, row: NewBankRow): Promise<BankRow> {
    const [created] = await database.db.insert(bank).values(row).returning();
    if (created === undefined) {
      throw new Error("insert bank returned no row");
    }
    return created;
  },

  listAll(database: Database): Promise<BankRow[]> {
    return database.db.select().from(bank).orderBy(bank.createdAt);
  },

  listByOwner(database: Database, ownerId: string): Promise<BankRow[]> {
    return database.db.select().from(bank).where(eq(bank.ownerId, ownerId)).orderBy(bank.createdAt);
  },
};
