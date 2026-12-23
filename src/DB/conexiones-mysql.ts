import 'dotenv/config';
import mysql from 'mysql2/promise';

// Same connection string as MikroORM, so both use the same database
export const pool = mysql.createPool({
  uri: process.env.DATABASE_URL,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  enableKeepAlive: true,         // avoids server timeouts from inactivity
  keepAliveInitialDelay: 0,
});
