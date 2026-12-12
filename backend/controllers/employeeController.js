const Employee = require("../models/employeeModel");
const Task = require("../models/taskModel");
const Expense = require("../models/expenseModel");
const { handle, httpError, isValidId, searchRegex, pick, today } = require("../utils/helpers");

const FIELDS = [
  "name", "role", "phone", "email", "address", "payType", "payRate",
  "joinDate", "status", "skills", "equipment", "emergencyContact", "notes",
];

/** Attach open/overdue/done task counts and total payouts to each employee. */
async function withWorkload(employees) {
  const ids = employees.map((e) => e._id);
  const now = today();

  const [taskAgg, payAgg] = await Promise.all([
    Task.aggregate([
      { $match: { assignedTo: { $in: ids } } },
      {
        $group: {
          _id: "$assignedTo",
          open:    { $sum: { $cond: [{ $ne: ["$status", "Done"] }, 1, 0] } },
          done:    { $sum: { $cond: [{ $eq: ["$status", "Done"] }, 1, 0] } },
          overdue: {
            $sum: {
              $cond: [{ $and: [{ $ne: ["$status", "Done"] }, { $lt: ["$dueDate", now] }] }, 1, 0],
            },
          },
        },
      },
    ]),
    Expense.aggregate([
      { $match: { employeeId: { $in: ids } } },
      { $group: { _id: "$employeeId", totalPaid: { $sum: "$amount" }, lastPaid: { $max: "$expenseDate" } } },
    ]),
  ]);

  const taskMap = Object.fromEntries(taskAgg.map((t) => [String(t._id), t]));
  const payMap = Object.fromEntries(payAgg.map((p) => [String(p._id), p]));

  return employees.map((e) => {
    const t = taskMap[String(e._id)] || {};
    const p = payMap[String(e._id)] || {};
    return {
      ...e,
      openTasks: t.open || 0,
      doneTasks: t.done || 0,
      overdueTasks: t.overdue || 0,
      totalPaid: p.totalPaid || 0,
      lastPaid: p.lastPaid || "",
    };
  });
}

const EmployeeController = {
  getAll: handle(async (req, res) => {
    const { status, role, q } = req.query;
    const filter = {};
    if (status && status !== "all") filter.status = status;
    if (role && role !== "all") filter.role = role;
    if (q && q.trim()) {
      const rx = searchRegex(q);
      filter.$or = [{ name: rx }, { phone: rx }, { email: rx }, { skills: rx }];
    }
    const employees = await Employee.find(filter).sort({ status: 1, name: 1 }).lean();
    res.json({ success: true, data: await withWorkload(employees) });
  }),

  getStats: handle(async (req, res) => {
    const [total, active, onLeave, byRole, monthlyPayroll] = await Promise.all([
      Employee.countDocuments(),
      Employee.countDocuments({ status: "Active" }),
      Employee.countDocuments({ status: "On Leave" }),
      Employee.aggregate([
        { $group: { _id: "$role", count: { $sum: 1 } } },
        { $project: { role: "$_id", count: 1, _id: 0 } },
        { $sort: { count: -1 } },
      ]),
      Employee.aggregate([
        { $match: { status: { $ne: "Inactive" }, payType: "Monthly" } },
        { $group: { _id: null, total: { $sum: "$payRate" } } },
      ]),
    ]);
    res.json({
      success: true,
      data: { total, active, onLeave, byRole, monthlyPayroll: monthlyPayroll[0]?.total || 0 },
    });
  }),

  getById: handle(async (req, res) => {
    const { id } = req.params;
    if (!isValidId(id)) throw httpError(400, "Invalid employee ID");
    const employee = await Employee.findById(id).lean();
    if (!employee) throw httpError(404, "Employee not found");

    const [[withStats], tasks, payouts] = await Promise.all([
      withWorkload([employee]),
      Task.find({ assignedTo: id })
        .populate("projectId", "projectName clientName")
        .sort({ status: 1, dueDate: 1 })
        .lean(),
      Expense.find({ employeeId: id }).sort({ expenseDate: -1 }).limit(50).lean(),
    ]);
    res.json({ success: true, data: { ...withStats, tasks, payouts } });
  }),

  create: handle(async (req, res) => {
    const data = pick(req.body, FIELDS);
    if (!data.name || !data.phone) throw httpError(400, "Name and phone are required");
    data.payRate = Number(data.payRate) || 0;
    const employee = await Employee.create(data);
    res.status(201).json({ success: true, message: "Employee added", data: employee });
  }),

  update: handle(async (req, res) => {
    const { id } = req.params;
    if (!isValidId(id)) throw httpError(400, "Invalid employee ID");
    const data = pick(req.body, FIELDS);
    if (data.payRate !== undefined) data.payRate = Number(data.payRate) || 0;
    const employee = await Employee.findByIdAndUpdate(id, data, { returnDocument: "after", runValidators: true });
    if (!employee) throw httpError(404, "Employee not found");
    res.json({ success: true, message: "Employee updated", data: employee });
  }),

  remove: handle(async (req, res) => {
    const { id } = req.params;
    if (!isValidId(id)) throw httpError(400, "Invalid employee ID");
    const employee = await Employee.findByIdAndDelete(id);
    if (!employee) throw httpError(404, "Employee not found");
    // Keep tasks & payout history, just unlink them
    await Task.updateMany({ assignedTo: id }, { assignedTo: null });
    res.json({ success: true, message: "Employee removed", data: { id } });
  }),
};

module.exports = EmployeeController;
