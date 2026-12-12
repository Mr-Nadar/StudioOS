const Expense = require("../models/expenseModel");
const { handle, httpError, isValidId, searchRegex, pick } = require("../utils/helpers");

const FIELDS = [
  "title", "category", "amount", "expenseDate", "paymentMode", "projectId",
  "employeeId", "vendor", "referenceNumber", "notes",
];

const POPULATE = [
  { path: "projectId", select: "projectName clientName" },
  { path: "employeeId", select: "name role" },
];

function clean(body) {
  const data = pick(body, FIELDS);
  if (data.projectId === "") data.projectId = null;
  if (data.employeeId === "") data.employeeId = null;
  for (const key of ["projectId", "employeeId"]) {
    if (data[key] && !isValidId(data[key])) throw httpError(400, `Invalid ${key}`);
  }
  if (data.amount !== undefined) {
    data.amount = Number(data.amount);
    if (!Number.isFinite(data.amount) || data.amount <= 0) {
      throw httpError(400, "Amount must be greater than 0");
    }
  }
  return data;
}

const ExpenseController = {
  /** GET /api/expenses?category=&startDate=&endDate=&projectId=&employeeId=&q= */
  getAll: handle(async (req, res) => {
    const { category, startDate, endDate, projectId, employeeId, q } = req.query;
    const filter = {};
    if (category && category !== "all") filter.category = category;
    if (startDate || endDate) {
      filter.expenseDate = {};
      if (startDate) filter.expenseDate.$gte = startDate;
      if (endDate) filter.expenseDate.$lte = endDate;
    }
    if (projectId && isValidId(projectId)) filter.projectId = projectId;
    if (employeeId && isValidId(employeeId)) filter.employeeId = employeeId;
    if (q && q.trim()) {
      const rx = searchRegex(q);
      filter.$or = [{ title: rx }, { vendor: rx }, { notes: rx }, { referenceNumber: rx }];
    }

    const limit = Math.min(parseInt(req.query.limit) || 200, 1000);
    const offset = parseInt(req.query.offset) || 0;
    const [expenses, total, sum] = await Promise.all([
      Expense.find(filter).populate(POPULATE).sort({ expenseDate: -1, createdAt: -1 }).skip(offset).limit(limit),
      Expense.countDocuments(filter),
      Expense.aggregate([{ $match: filter }, { $group: { _id: null, amount: { $sum: "$amount" } } }]),
    ]);
    res.json({
      success: true,
      data: expenses,
      pagination: { total, limit, offset },
      totalAmount: sum[0]?.amount || 0,
    });
  }),

  getById: handle(async (req, res) => {
    if (!isValidId(req.params.id)) throw httpError(400, "Invalid expense ID");
    const expense = await Expense.findById(req.params.id).populate(POPULATE);
    if (!expense) throw httpError(404, "Expense not found");
    res.json({ success: true, data: expense });
  }),

  create: handle(async (req, res) => {
    const data = clean(req.body);
    if (!data.title || !data.amount || !data.expenseDate) {
      throw httpError(400, "Title, amount and date are required");
    }
    const expense = await Expense.create(data);
    await expense.populate(POPULATE);
    res.status(201).json({ success: true, message: "Expense recorded", data: expense });
  }),

  update: handle(async (req, res) => {
    if (!isValidId(req.params.id)) throw httpError(400, "Invalid expense ID");
    const expense = await Expense.findByIdAndUpdate(req.params.id, clean(req.body), {
      returnDocument: "after",
      runValidators: true,
    }).populate(POPULATE);
    if (!expense) throw httpError(404, "Expense not found");
    res.json({ success: true, message: "Expense updated", data: expense });
  }),

  remove: handle(async (req, res) => {
    if (!isValidId(req.params.id)) throw httpError(400, "Invalid expense ID");
    const expense = await Expense.findByIdAndDelete(req.params.id);
    if (!expense) throw httpError(404, "Expense not found");
    res.json({ success: true, message: "Expense deleted", data: { id: req.params.id } });
  }),
};

module.exports = ExpenseController;
