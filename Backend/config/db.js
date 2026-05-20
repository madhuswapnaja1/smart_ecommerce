const mysql = require("mysql2");

const db = mysql.createConnection({
    host: "localhost",
    user: "root",        // ← your MySQL username
    password: "priya15",        // ← your MySQL password
    database: "price_comparison"
});

db.connect((err) => {
    if (err) {
        console.error("❌ MySQL connection failed:", err.message);
        process.exit(1);
    }
    console.log("✅ MySQL connected successfully");
    runMigrations();
});

function runMigrations() {
    // First fix existing narrow columns that cause "Data too long" errors
    const fixes = [
        `ALTER TABLE products MODIFY COLUMN rating VARCHAR(100)`,
        `ALTER TABLE products MODIFY COLUMN name VARCHAR(500)`,
        `ALTER TABLE products MODIFY COLUMN price VARCHAR(100)`,
    ];

    fixes.forEach(sql => {
        db.query(sql, (err) => {
            if (err && err.code !== "ER_DUP_FIELDNAME") {
                console.warn("Column fix warning:", err.message);
            }
        });
    });

    // Add new columns if missing
    const newCols = [
        `ALTER TABLE products ADD COLUMN IF NOT EXISTS description TEXT`,
        `ALTER TABLE products ADD COLUMN IF NOT EXISTS original_price VARCHAR(100)`,
        `ALTER TABLE products ADD COLUMN IF NOT EXISTS discount VARCHAR(100)`,
        `ALTER TABLE products ADD COLUMN IF NOT EXISTS review_count VARCHAR(100)`,
        `ALTER TABLE products ADD COLUMN IF NOT EXISTS badge VARCHAR(200)`,
    ];

    newCols.forEach(sql => {
        db.query(sql, (err) => {
            if (err && err.code !== "ER_DUP_FIELDNAME") {
                console.warn("Migration warning:", err.message);
            }
        });
    });

    console.log("✅ DB schema up to date");
}

module.exports = db;