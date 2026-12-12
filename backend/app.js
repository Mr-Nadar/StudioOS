require("dotenv").config();

const express = require("express");
const cors = require("cors");
const mongoose = require("mongoose");

const connectDB = require("./config/db");
const projectRoutes = require("./routes/projectRoutes");
const paymentRoutes = require("./routes/paymentRoutes");
const eventRoutes = require("./routes/eventRoutes");
const clientRoutes = require("./routes/clientRoutes");
const employeeRoutes = require("./routes/employeeRoutes");
const taskRoutes = require("./routes/taskRoutes");
const expenseRoutes = require("./routes/expenseRoutes");
const financeRoutes = require("./routes/financeRoutes");

const app = express();

// Connect to MongoDB
connectDB().catch(() => {
  // Logged in connectDB; /api/health reports the state. Don't crash the process.
});

// Middleware
app.use(cors());
app.use(express.json());

// Root Route
app.get("/", (req, res) => {
  res.json({
    message: "📸 StudioOS Backend Running 🚀",
  });
});

// Routes
app.use("/api/projects", projectRoutes);
app.use("/api/payments", paymentRoutes);
app.use("/api/events", eventRoutes);
app.use("/api/clients", clientRoutes);
app.use("/api/employees", employeeRoutes);
app.use("/api/tasks", taskRoutes);
app.use("/api/expenses", expenseRoutes);
app.use("/api/finance", financeRoutes);

// Health Check
app.get("/api/health", (req, res) => {
  const state = mongoose.connection.readyState;

  const stateMap = {
    0: "disconnected",
    1: "connected",
    2: "connecting",
    3: "disconnecting",
  };

  if (state === 1) {
    return res.json({
      success: true,
      message: "Backend and MongoDB are connected successfully.",
      database: mongoose.connection.name,
      status: stateMap[state],
    });
  }

  res.status(500).json({
    success: false,
    message: "MongoDB is not connected.",
    status: stateMap[state] || "unknown",
  });
});

// 404 Handler
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: "Route not found",
  });
});

// Error Handler (e.g. malformed JSON bodies)
// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  const status = err.status || err.statusCode || 500;
  if (status === 500) console.error(err);
  res.status(status).json({ success: false, error: err.message || "Server error" });
});

module.exports = app;