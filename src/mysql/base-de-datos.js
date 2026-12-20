import mysql from "serverless-mysql";

const obtenerConfig = (database) => {
  const port = Number(process.env.DB_PORT);

  return {
    host: process.env.DB_HOST || "127.0.0.1",
    user: process.env.DB_USER || "root",
    password: process.env.DB_PASSWORD ?? "",
    port: Number.isInteger(port) && port > 0 ? port : 3306,
    database,
  };
};

export const consultar = async (database, sql, values = []) => {
  const db = mysql({ config: obtenerConfig(database) });

  try {
    return await db.query(sql, values);
  } finally {
    await db.end();
  }
};
