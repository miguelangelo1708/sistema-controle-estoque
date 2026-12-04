const mysql = require('mysql2/promise');
require('dotenv').config();

// Pool de conexões: reutiliza conexões em vez de abrir uma nova a cada
// requisição, o que é importante mesmo com poucos usuários simultâneos.
const pool = mysql.createPool({
    host: process.env.DB_HOST,
    port: process.env.DB_PORT || 3306,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0,
    decimalNumbers: true // retorna DECIMAL do MySQL como number, não string
});

module.exports = pool;
