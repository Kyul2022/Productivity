import pg from "pg";

export function createPool(databaseUrl: string): pg.Pool {
  return new pg.Pool({
    connectionString: databaseUrl,
    max: 5,
  });
}

export async function pingDatabase(pool: pg.Pool): Promise<void> {
  await pool.query("select 1 as ok");
}
