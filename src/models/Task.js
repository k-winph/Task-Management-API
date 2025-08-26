const fs = require("fs").promises;
const path = require("path");

const DATA_FILE = path.join(__dirname, "..", "..", "data", "tasks.json");

async function load() {
    try {
        const raw = await fs.readFile(DATA_FILE, "utf8");
        const data = JSON.parse(raw);
        return Array.isArray(data) ? data : [];
    } catch (e) {
        if (e.code === "ENOENT") {
            await save([]);
            return [];
        }
        throw e;
    }
}
async function save(list) {
    await fs.writeFile(DATA_FILE, JSON.stringify(list, null, 2), "utf8");
}
function genId() {
    return `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
}
function isISODateString(s) {
    if (typeof s !== "string") return false;
    const d = new Date(s);
    return !Number.isNaN(d.getTime()) && s.length >= 10;
}
function normStr(v) {
    return typeof v === "string" ? v.trim() : v;
}

const STATUS = ["pending", "in_progress", "done"];
const PRIORITY = ["low", "normal", "high"];

function validate(payload, opts = {}) {
    const partial = !!opts.partial;
    const errors = {};

    const title = payload.title;
    const status = payload.status;
    const priority = payload.priority;
    const dueDate = payload.dueDate;
    const assignee = payload.assignee;

    if (!partial || title !== undefined) {
        if (typeof title !== "string" || !title.trim()) {
            errors.title = "title is required (non-empty string)";
        }
    }
    if (status !== undefined) {
        if (!STATUS.includes(status)) errors.status = `status must be one of ${STATUS.join(", ")}`;
    }
    if (priority !== undefined) {
        if (!PRIORITY.includes(priority))
            errors.priority = `priority must be one of ${PRIORITY.join(", ")}`;
    }
    if (dueDate !== undefined && dueDate !== null) {
        if (!isISODateString(dueDate)) errors.dueDate = "dueDate must be a valid ISO date string";
    }
    if (assignee !== undefined && assignee !== null) {
        if (typeof assignee !== "string") errors.assignee = "assignee must be a string";
    }

    return { isValid: Object.keys(errors).length === 0, errors };
}

function applyFilters(list, f = {}) {
    let out = list;

    if (f.status) out = out.filter(t => (t.status || "").toLowerCase() === String(f.status).toLowerCase());
    if (f.priority) out = out.filter(t => (t.priority || "").toLowerCase() === String(f.priority).toLowerCase());
    if (f.assignee) out = out.filter(t => (t.assignee || "").toLowerCase() === String(f.assignee).toLowerCase());

    if (f.search) {
        const needle = String(f.search).toLowerCase();
        out = out.filter(
            t =>
                (t.title || "").toLowerCase().includes(needle) ||
                (t.description || "").toLowerCase().includes(needle)
        );
    }

    if (f.dueBefore) {
        const lim = new Date(f.dueBefore).getTime();
        if (!Number.isNaN(lim)) out = out.filter(t => t.dueDate && new Date(t.dueDate).getTime() <= lim);
    }
    if (f.dueAfter) {
        const lim = new Date(f.dueAfter).getTime();
        if (!Number.isNaN(lim)) out = out.filter(t => t.dueDate && new Date(t.dueDate).getTime() >= lim);
    }

    return out;
}

const Task = {
    STATUS,
    PRIORITY,

    validate,

    async getAll(filters = {}) {
        const list = await load();
        return applyFilters(list, filters);
    },

    async getById(id) {
        const list = await load();
        return list.find(t => String(t.id) === String(id)) || null;
    },

    async create(data) {
        const list = await load();

        // หา id สูงสุดจากรายการปัจจุบัน
        const maxId = list.length > 0 ? Math.max(...list.map(t => Number(t.id))) : 0;
        const newId = maxId + 1;

        const now = new Date().toISOString();
        const payload = {
            id: newId,
            title: (data.title || "").trim(),
            description: (data.description || "").trim(),
            completed: data.completed === true, // ถ้าไม่ส่งมา จะเป็น false
            createdAt: now,
            updatedAt: now,
        };

        const { isValid, errors } = validate(payload);
        if (!isValid) {
            const err = new Error("Validation failed");
            err.status = 400;
            err.details = errors;
            throw err;
        }

        list.push(payload);
        await save(list);
        return payload;
    },

    async update(id, patch) {
        const list = await load();
        const idx = list.findIndex(t => String(t.id) === String(id));
        if (idx === -1) return null;

        const merged = {
            ...list[idx],
            ...patch,
        };

        if (merged.title !== undefined) merged.title = normStr(merged.title);
        if (merged.description !== undefined) merged.description = normStr(merged.description);
        if (merged.assignee !== undefined) merged.assignee = normStr(merged.assignee);
        if (merged.status && !STATUS.includes(merged.status)) merged.status = list[idx].status;
        if (merged.priority && !PRIORITY.includes(merged.priority)) merged.priority = list[idx].priority;
        if (merged.dueDate !== undefined && merged.dueDate !== null) {
            merged.dueDate = new Date(merged.dueDate).toISOString();
        }

        const { isValid, errors } = validate(merged, { partial: true });
        if (!isValid) {
            const err = new Error("Validation failed");
            err.status = 400;
            err.details = errors;
            throw err;
        }

        merged.updatedAt = new Date().toISOString();
        list[idx] = merged;
        await save(list);
        return merged;
    },

    async delete(id) {
        const list = await load();
        const idx = list.findIndex(t => String(t.id) === String(id));
        if (idx === -1) return false;
        list.splice(idx, 1);
        await save(list);
        return true;
    },

    async stats() {
        const list = await load();
        const byStatus = Object.fromEntries(STATUS.map(s => [s, 0]));
        const byPriority = Object.fromEntries(PRIORITY.map(p => [p, 0]));
        let overdue = 0;

        const now = Date.now();
        for (const t of list) {
            if (t.status && byStatus[t.status] !== undefined) byStatus[t.status] += 1;
            if (t.priority && byPriority[t.priority] !== undefined) byPriority[t.priority] += 1;

            if (t.dueDate) {
                const d = new Date(t.dueDate).getTime();
                if (!Number.isNaN(d) && d < now && t.status !== "done") overdue += 1;
            }
        }

        return {
            total: list.length,
            byStatus,
            byPriority,
            overdue,
        };
    },
};

module.exports = Task;
