const Task = require("../models/taskModel");
const { handle, httpError, isValidId, searchRegex, pick, today, addDays } = require("../utils/helpers");

const FIELDS = [
  "title", "description", "type", "projectId", "assignedTo", "priority",
  "status", "startDate", "dueDate", "notes",
];

const POPULATE = [
  { path: "projectId", select: "projectName clientName" },
  { path: "assignedTo", select: "name role phone" },
];

const PRIORITY_RANK = { Urgent: 0, High: 1, Medium: 2, Low: 3 };

function clean(body) {
  const data = pick(body, FIELDS);
  // Empty strings from <select> mean "none"
  if (data.projectId === "") data.projectId = null;
  if (data.assignedTo === "") data.assignedTo = null;
  for (const key of ["projectId", "assignedTo"]) {
    if (data[key] && !isValidId(data[key])) throw httpError(400, `Invalid ${key}`);
  }
  return data;
}

/** Keep completedAt in step with the status. */
function stampCompletion(data) {
  if (data.status === "Done") data.completedAt = today();
  else if (data.status) data.completedAt = "";
  return data;
}

const TaskController = {
  /**
   * GET /api/tasks
   * Filters: status, type (comma-separated allowed), assignedTo, projectId,
   * priority, due=overdue|today|week, q (search)
   */
  getAll: handle(async (req, res) => {
    const { status, type, assignedTo, projectId, priority, due, q } = req.query;
    const filter = {};
    const now = today();

    if (status && status !== "all") {
      filter.status = status === "open" ? { $ne: "Done" } : status;
    }
    if (type && type !== "all") filter.type = { $in: String(type).split(",") };
    if (priority && priority !== "all") filter.priority = priority;
    if (assignedTo === "unassigned") filter.assignedTo = null;
    else if (assignedTo && assignedTo !== "all") {
      if (!isValidId(assignedTo)) throw httpError(400, "Invalid assignedTo");
      filter.assignedTo = assignedTo;
    }
    if (projectId) {
      if (!isValidId(projectId)) throw httpError(400, "Invalid projectId");
      filter.projectId = projectId;
    }
    if (due === "overdue") {
      filter.dueDate = { $lt: now };
      filter.status = { $ne: "Done" };
    } else if (due === "today") {
      filter.dueDate = now;
    } else if (due === "week") {
      filter.dueDate = { $gte: now, $lte: addDays(now, 7) };
    }
    if (q && q.trim()) {
      const rx = searchRegex(q);
      filter.$or = [{ title: rx }, { description: rx }, { notes: rx }];
    }

    const limit = Math.min(parseInt(req.query.limit) || 500, 1000);
    const tasks = await Task.find(filter).populate(POPULATE).sort({ dueDate: 1 }).limit(limit).lean();

    // Within the same due date, most urgent first
    tasks.sort((a, b) =>
      a.dueDate === b.dueDate
        ? (PRIORITY_RANK[a.priority] ?? 9) - (PRIORITY_RANK[b.priority] ?? 9)
        : a.dueDate < b.dueDate ? -1 : 1
    );
    res.json({ success: true, data: tasks });
  }),

  getStats: handle(async (req, res) => {
    const now = today();
    const weekEnd = addDays(now, 7);
    const base = {};
    if (req.query.type) base.type = { $in: String(req.query.type).split(",") };

    const [total, byStatus, overdue, dueToday, dueThisWeek, completedThisWeek] = await Promise.all([
      Task.countDocuments(base),
      Task.aggregate([
        { $match: base },
        { $group: { _id: "$status", count: { $sum: 1 } } },
      ]),
      Task.countDocuments({ ...base, status: { $ne: "Done" }, dueDate: { $lt: now } }),
      Task.countDocuments({ ...base, status: { $ne: "Done" }, dueDate: now }),
      Task.countDocuments({ ...base, status: { $ne: "Done" }, dueDate: { $gte: now, $lte: weekEnd } }),
      Task.countDocuments({ ...base, status: "Done", completedAt: { $gte: addDays(now, -7) } }),
    ]);

    const statusCounts = Object.fromEntries(Task.STATUSES.map((s) => [s, 0]));
    byStatus.forEach((s) => (statusCounts[s._id] = s.count));

    res.json({
      success: true,
      data: {
        total,
        open: total - statusCounts.Done,
        byStatus: statusCounts,
        overdue,
        dueToday,
        dueThisWeek,
        completedThisWeek,
      },
    });
  }),

  getById: handle(async (req, res) => {
    if (!isValidId(req.params.id)) throw httpError(400, "Invalid task ID");
    const task = await Task.findById(req.params.id).populate(POPULATE);
    if (!task) throw httpError(404, "Task not found");
    res.json({ success: true, data: task });
  }),

  create: handle(async (req, res) => {
    const data = stampCompletion(clean(req.body));
    if (!data.title || !data.dueDate) throw httpError(400, "Title and due date are required");
    const task = await Task.create(data);
    await task.populate(POPULATE);
    res.status(201).json({ success: true, message: "Task created", data: task });
  }),

  update: handle(async (req, res) => {
    if (!isValidId(req.params.id)) throw httpError(400, "Invalid task ID");
    const data = stampCompletion(clean(req.body));
    const task = await Task.findByIdAndUpdate(req.params.id, data, { returnDocument: "after", runValidators: true })
      .populate(POPULATE);
    if (!task) throw httpError(404, "Task not found");
    res.json({ success: true, message: "Task updated", data: task });
  }),

  updateStatus: handle(async (req, res) => {
    if (!isValidId(req.params.id)) throw httpError(400, "Invalid task ID");
    const { status } = req.body;
    if (!Task.STATUSES.includes(status)) throw httpError(400, "Invalid status");
    const task = await Task.findByIdAndUpdate(req.params.id, stampCompletion({ status }), { returnDocument: "after" })
      .populate(POPULATE);
    if (!task) throw httpError(404, "Task not found");
    res.json({ success: true, message: "Status updated", data: task });
  }),

  remove: handle(async (req, res) => {
    if (!isValidId(req.params.id)) throw httpError(400, "Invalid task ID");
    const task = await Task.findByIdAndDelete(req.params.id);
    if (!task) throw httpError(404, "Task not found");
    res.json({ success: true, message: "Task deleted", data: { id: req.params.id } });
  }),
};

module.exports = TaskController;
