import dotenv from "dotenv";
dotenv.config();

import express from "express";
import bodyParser from "body-parser";
import jwt from "jsonwebtoken";
import pkg from "pg";
const { Pool } = pkg;

import cors from "cors";

const app = express();
app.use(cors({
  origin: "http://localhost:5007",
  methods: ["GET", "POST"],
  credentials: true
}));
app.use(express.json());

app.use(bodyParser.json());

// Connect to PostgreSQL
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});
pool.query("SELECT current_database()", (err, result) => {
  console.log("Connected to DB:", result?.rows[0].current_database);
});

// 🔹 Sign Up
app.post("/api/signup", async (req, res) => {
  const { email, password } = req.body;

  console.log("Incoming signup:", email, password); // 🐞 Debug

  if (!email || !password) {
    return res.status(400).json({ message: "Email and password required" });
  }

  try {
    // Check if user already exists
    console.log("Signup request for:", email);

    const userCheck = await pool.query(
      "SELECT * FROM users WHERE email = $1",
      [email]
    );
console.log("QUERY RESULT:", userCheck.rows);
    if (userCheck.rows.length > 0) {
      return res.status(400).json({ message: "Email already exists" });
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Insert new user
    const newUser = await pool.query(
      "INSERT INTO users (email, password) VALUES ($1, $2) RETURNING *",
      [email, hashedPassword]
    );

    console.log("NEW USER:", newUser.rows[0]);

    res.json({ message: "Signup successful", user: newUser.rows[0] });
  } catch (err) {
    console.error("Signup error:", err.message);
    res.status(500).json({ message: "Server error" });
  }
});

import bcrypt from "bcrypt";

// 🔹 Login
app.post("/api/login", async (req, res) => {
  const { email, password } = req.body;
  console.log("🔹 Login request received:", email);

  try {
    const result = await pool.query("SELECT * FROM users WHERE email=$1", [email]);
    console.log("🔹 Query result:", result.rows);

    if (result.rows.length === 0) {
      console.log("❌ No user found");
      return res.status(400).json({ message: "Invalid email" });
    }

    const user = result.rows[0];
    console.log("🔹 User found:", user);

    const isValid = await bcrypt.compare(password, user.password);
    console.log("🔹 Password check:", isValid);

    if (!isValid) {
      return res.status(400).json({ message: "Invalid password" });
    }

    const token = jwt.sign(
      { id: user.id, email: user.email },
      "SECRET_KEY",
      { expiresIn: "1h" }
    );

    console.log("✅ Login success");
    res.json({ message: "Login successful", token });
  } catch (err) {
    console.error("❌ Login error:", err.message);
    res.status(500).json({ message: "Server error" });
  }
});


// Start server
app.listen(5000, () => {
  console.log("Server running on http://localhost:5000");
});
