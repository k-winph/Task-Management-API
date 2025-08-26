const express = require("express");
const cors = require("cors");
const morgan = require("morgan");

const taskRoutes = require("./routes/taskRoutes");

const app = express();

app.use(cors());
app.use(express.json());
app.use(morgan("combined"));

app.use("/api/tasks", taskRoutes);

app.get("/", (req, res) => {
  res.json({
    message: "Welcome to Task Management API",
    version: "1.0.0",
    endpoints: {
      "GET /api/tasks": "Get all tasks",
      "GET /api/tasks/:id": "Get task by ID",
      "POST /api/tasks": "Create new task",
      "PUT /api/tasks/:id": "Update task by ID",
      "DELETE /api/tasks/:id": "Delete task by ID",
      "GET /api/tasks/stats": "Get statistics",
    },
  });
});

app.use("*", (req, res) => {
  res.status(404).json({
    success: false,
    message: "Route not found",
  });
});

app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(err.status || 500).json({
    success: false,
    message: err.message || "Something went wrong!",
    errors: err.details || undefined,
  });
});

module.exports = app;
