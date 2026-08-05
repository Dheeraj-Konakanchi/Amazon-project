const mysql = require('mysql2');

const connection = mysql.createConnection({
  host: 'localhost',
  user: 'root',
  password: 'Dheeraj@3999',
  database: 'amazon_db'
});

connection.connect((err) => {
  if (err) {
    console.log('Database connection failed!');
    console.log(err);
    return;
  }

  console.log('Connected to MySQL successfully!');
});

module.exports = connection;