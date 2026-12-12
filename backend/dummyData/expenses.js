// expenses.js — dummy expenses. daysAgo is relative to the day you run the seed.
module.exports = [
  { title: "Monthly salary — Arjun",   category: "Salary",            amount: 45000, daysAgo: 12, employee: "Arjun Mehta",  paymentMode: "Bank Transfer" },
  { title: "Monthly salary — Neha",    category: "Salary",            amount: 50000, daysAgo: 12, employee: "Neha Kapoor",  paymentMode: "Bank Transfer" },
  { title: "Monthly salary — Rohit",   category: "Salary",            amount: 35000, daysAgo: 12, employee: "Rohit Verma",  paymentMode: "Bank Transfer" },
  { title: "Drone shoot fee",          category: "Freelancer",        amount: 8000,  daysAgo: 30, employee: "Vikram Singh", projectName: "Sharma-Patel Wedding", paymentMode: "UPI" },
  { title: "Studio rent",              category: "Rent",              amount: 30000, daysAgo: 8,  paymentMode: "Bank Transfer", vendor: "Landlord" },
  { title: "Album printing (2 copies)",category: "Printing & Albums", amount: 18500, daysAgo: 5,  projectName: "Sharma-Patel Wedding", paymentMode: "UPI", vendor: "PrintHouse" },
  { title: "Travel to Jaipur venue",   category: "Travel",            amount: 6200,  daysAgo: 40, projectName: "Sharma-Patel Wedding", paymentMode: "Card" },
  { title: "Adobe Creative Cloud",     category: "Software",          amount: 4230,  daysAgo: 3,  paymentMode: "Card", vendor: "Adobe" },
  { title: "Lens rental 70-200mm",     category: "Equipment Rental",  amount: 3500,  daysAgo: 45, paymentMode: "UPI" },
  { title: "Instagram ads",            category: "Marketing",         amount: 5000,  daysAgo: 70, paymentMode: "Card" },
  { title: "New SD cards & batteries", category: "Equipment",         amount: 12800, daysAgo: 95, paymentMode: "Card" },
];
