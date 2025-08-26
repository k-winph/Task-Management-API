// src/controllers/taskController.js
const Task = require("../models/Task");

class TaskController {
  static async getAll(req, res, next) {
    try {
      const data = await Task.getAll();
      res.json({ success: true, count: data.length, data });
    } catch (e) {
      next(e);
    }
  }

  static async getById(req, res, next) {
    try {
      const item = await Task.getById(req.params.id);
      if (!item) return res.status(404).json({ success: false, message: "Task not found" });
      res.json({ success: true, data: item });
    } catch (e) {
      next(e);
    }
  }

  static async create(req, res, next) {
    try {
      const { isValid, errors } = Task.validate(req.body);
      if (!isValid) {
        return res.status(400).json({ success: false, message: "Validation failed", errors });
      }

      const created = await Task.create(req.body);
      res.status(201).json({
        success: true,
        message: "Task created successfully",
        data: created,
      });
    } catch (e) {
      next(e);
    }
  }

  static async update(req, res, next) {
    try {
      const existing = await Task.getById(req.params.id);
      if (!existing) return res.status(404).json({ success: false, message: "Task not found" });

      const merged = { ...existing, ...req.body };
      const { isValid, errors } = Task.validate(merged, { partial: true });
      if (!isValid) {
        return res.status(400).json({ success: false, message: "Validation failed", errors });
      }

      const updated = await Task.update(req.params.id, req.body);
      res.json({
        success: true,
        message: "Task updated successfully",
        data: updated,
      });
    } catch (e) {
      next(e);
    }
  }

  static async remove(req, res, next) {
    try {
      const ok = await Task.delete(req.params.id);
      if (!ok) return res.status(404).json({ success: false, message: "Task not found" });
      res.json({ success: true, message: "Task deleted successfully" });
    } catch (e) {
      next(e);
    }
  }

  static async stats(req, res, next) {
    try {
      const data = await Task.stats();
      res.json({ success: true, data });
    } catch (e) {
      next(e);
    }
  }
}

TaskController.delete = TaskController.remove;

module.exports = TaskController;
