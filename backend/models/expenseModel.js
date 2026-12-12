const mongoose = require("mongoose");

const EXPENSE_CATEGORIES = [
  "Salary",
  "Freelancer",
  "Equipment",
  "Equipment Rental",
  "Travel",
  "Printing & Albums",
  "Rent",
  "Utilities",
  "Marketing",
  "Software",
  "Food",
  "Other",
];

const expenseSchema = new mongoose.Schema(
  {
    title:       { type: String, required: true, trim: true },
    category:    { type: String, enum: EXPENSE_CATEGORIES, default: "Other" },
    amount:      { type: Number, required: true, min: 0 },
    expenseDate: { type: String, required: true },
    paymentMode: { type: String, default: "Cash" },
    // Optional links: an expense can belong to a project and/or be a payout to an employee
    projectId:   { type: mongoose.Schema.Types.ObjectId, ref: "Project", default: null },
    employeeId:  { type: mongoose.Schema.Types.ObjectId, ref: "Employee", default: null },
    vendor:      { type: String, default: "" },
    referenceNumber: { type: String, default: "" },
    notes:       { type: String, default: "" },
  },
  { timestamps: true }
);

expenseSchema.index({ expenseDate: -1 });

const Expense = mongoose.models.Expense || mongoose.model("Expense", expenseSchema);
Expense.CATEGORIES = EXPENSE_CATEGORIES;

module.exports = Expense;
