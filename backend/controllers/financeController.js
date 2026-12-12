const mongoose = require("mongoose");
require("../models/projectModel");
require("../models/paymentModel");
const Expense = require("../models/expenseModel");
const { handle, today } = require("../utils/helpers");

const Payment = () => mongoose.model("Payment");
const Project = () => mongoose.model("Project");

/** List the last `n` months as "YYYY-MM", oldest first. */
function lastMonths(n) {
  const out = [];
  const d = new Date();
  d.setUTCDate(1);
  for (let i = n - 1; i >= 0; i--) {
    const m = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() - i, 1));
    out.push(m.toISOString().slice(0, 7));
  }
  return out;
}

function sumBy(collection, match) {
  return collection.aggregate([
    { $match: match },
    { $group: { _id: null, total: { $sum: "$amount" }, count: { $sum: 1 } } },
  ]).then((r) => ({ total: r[0]?.total || 0, count: r[0]?.count || 0 }));
}

function monthly(collection, dateField, fromMonth) {
  return collection.aggregate([
    { $match: { [dateField]: { $gte: `${fromMonth}-01` } } },
    { $group: { _id: { $substrBytes: [`$${dateField}`, 0, 7] }, total: { $sum: "$amount" } } },
  ]);
}

const FinanceController = {
  /**
   * GET /api/finance/summary?startDate=YYYY-MM-DD&endDate=YYYY-MM-DD
   * Defaults to the current month.
   */
  getSummary: handle(async (req, res) => {
    const now = today();
    const startDate = req.query.startDate || `${now.slice(0, 7)}-01`;
    const endDate = req.query.endDate || now;
    const months = lastMonths(12);

    const paymentRange = { paymentDate: { $gte: startDate, $lte: endDate } };
    const expenseRange = { expenseDate: { $gte: startDate, $lte: endDate } };

    const [
      income,
      expense,
      allTimeIncome,
      allTimeExpense,
      receivables,
      incomeMonthly,
      expenseMonthly,
      byCategory,
      incomeByMode,
      topPending,
    ] = await Promise.all([
      sumBy(Payment(), paymentRange),
      sumBy(Expense, expenseRange),
      sumBy(Payment(), {}),
      sumBy(Expense, {}),
      Project().aggregate([
        { $match: { balance: { $gt: 0 }, status: { $ne: "Archived" } } },
        { $group: { _id: null, total: { $sum: "$balance" }, count: { $sum: 1 } } },
      ]),
      monthly(Payment(), "paymentDate", months[0]),
      monthly(Expense, "expenseDate", months[0]),
      Expense.aggregate([
        { $match: expenseRange },
        { $group: { _id: "$category", total: { $sum: "$amount" }, count: { $sum: 1 } } },
        { $project: { category: "$_id", total: 1, count: 1, _id: 0 } },
        { $sort: { total: -1 } },
      ]),
      Payment().aggregate([
        { $match: paymentRange },
        { $group: { _id: "$paymentMode", total: { $sum: "$amount" } } },
        { $project: { mode: "$_id", total: 1, _id: 0 } },
        { $sort: { total: -1 } },
      ]),
      Project().find({ balance: { $gt: 0 }, status: { $ne: "Archived" } })
        .sort({ balance: -1 })
        .limit(8)
        .select("projectName clientName phone balance totalAmount endDate status")
        .lean(),
    ]);

    const inMap = Object.fromEntries(incomeMonthly.map((m) => [m._id, m.total]));
    const exMap = Object.fromEntries(expenseMonthly.map((m) => [m._id, m.total]));
    const trend = months.map((month) => {
      const inc = inMap[month] || 0;
      const exp = exMap[month] || 0;
      return { month, income: inc, expense: exp, profit: inc - exp };
    });

    res.json({
      success: true,
      data: {
        range: { startDate, endDate },
        income: income.total,
        incomeCount: income.count,
        expense: expense.total,
        expenseCount: expense.count,
        profit: income.total - expense.total,
        margin: income.total > 0 ? Math.round(((income.total - expense.total) / income.total) * 100) : 0,
        allTime: {
          income: allTimeIncome.total,
          expense: allTimeExpense.total,
          profit: allTimeIncome.total - allTimeExpense.total,
        },
        receivables: receivables[0]?.total || 0,
        receivableProjects: receivables[0]?.count || 0,
        trend,
        byCategory,
        incomeByMode,
        topPending,
      },
    });
  }),
};

module.exports = FinanceController;
