const express = require("express");
const cors = require("cors");
const morgan = require("morgan");
const taskRoutes = require("./src/routes/taskRoutes");
const app = express();
const PORT = process.env.PORT || 3000;
// Middleware
app.use(cors());
app.use(express.json());
app.use(morgan("combined"));
// Routes
app.use("/api/tasks", taskRoutes);
// Default route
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
        },
    });
});
// 404 Handler
app.use("*", (req, res) => {
    res.status(404).json({
        success: false,
        message: "Route not found",
    });
});
// Error Handler
app.use((err, req, res, next) => {
    console.error(err.stack);
    res.status(500).json({
        success: false,
        message: "Something went wrong!",
    });
});
app.listen(PORT, () => {
    console.log(`🚀🚀 Server is running on port ${PORT}`);
    console.log(`📚📚 Books Library API is ready!`);
    console.log(`🌐🌐 Visit: http://localhost:${PORT}`);
});
module.exports = app; 