import mysql from 'mysql2/promise';

//la configuracion que tiene la conexion a la base de datos más el guapo usuario con el que se ingresa
//cada dato sale de una variable de entorno (ver .env.example); si no está definida se usa el valor local de siempre
//los nombres MYSQLHOST, MYSQLPORT, etc. son los que usa Railway para sus bases MySQL
export const pool = mysql.createPool({
  host: process.env.MYSQLHOST ?? '127.0.0.1',
  port: Number(process.env.MYSQLPORT ?? 3306),
  user: process.env.MYSQLUSER ?? 'dsw',
  password: process.env.MYSQLPASSWORD ?? '1234',
  database: process.env.MYSQLDATABASE ?? 'tp',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  enableKeepAlive: true, //evita que de timeout desde el lado del servidor por inactividad
  keepAliveInitialDelay: 0,
  dateStrings: true, //las fechas (DATE) se devuelven como texto 'AAAA-MM-DD' en vez de objetos Date con zona horaria
  timezone: 'Z', //los Date que se guardan se escriben en UTC, así una fecha no se corre un día por el huso horario
  decimalNumbers: true, //los DECIMAL (precios y montos) se devuelven como number en vez de string
});
