import { resource } from "./resource";

export const EXPENSE_CATEGORIES = [
  "Salary", "Freelancer", "Equipment", "Equipment Rental", "Travel", "Printing & Albums",
  "Rent", "Utilities", "Marketing", "Software", "Food", "Other",
];
export const PAYMENT_MODES = ["Cash", "UPI", "Bank Transfer", "Cheque", "Card"];

const ExpenseService = resource("/expenses");
export default ExpenseService;
