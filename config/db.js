const mysql = require('mysql');

const pool = mysql.createPool({
  connectionLimit: 10,
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT) || 3306,
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'sndms_db',
  charset: 'utf8mb4',
  dateStrings: true,
  multipleStatements: false
});

function query(sql, values, callback) {
  pool.query(sql, values, callback);
}

function transaction(work, callback) {
  pool.getConnection((connectionError, connection) => {
    if (connectionError) return callback(connectionError);
    connection.beginTransaction((beginError) => {
      if (beginError) {
        connection.release();
        return callback(beginError);
      }

      work(connection, (workError, result) => {
        if (workError) {
          return connection.rollback(() => {
            connection.release();
            callback(workError);
          });
        }
        connection.commit((commitError) => {
          if (commitError) {
            return connection.rollback(() => {
              connection.release();
              callback(commitError);
            });
          }
          connection.release();
          callback(null, result);
        });
      });
    });
  });
}

module.exports = { pool, query, transaction };
