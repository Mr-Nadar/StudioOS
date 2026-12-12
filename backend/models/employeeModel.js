const mongoose = require("mongoose");

const ROLES = [
  "Photographer",
  "Videographer",
  "Cinematographer",
  "Editor",
  "Album Designer",
  "Drone Operator",
  "Assistant",
  "Manager",
  "Other",
];

const employeeSchema = new mongoose.Schema(
  {
    name:     { type: String, required: true, trim: true },
    role:     { type: String, enum: ROLES, default: "Photographer" },
    phone:    { type: String, required: true, trim: true },
    email:    { type: String, default: "", trim: true },
    address:  { type: String, default: "" },
    // How the employee is paid: fixed monthly salary, per event/shoot, or per day
    payType:  { type: String, enum: ["Monthly", "Per Event", "Per Day"], default: "Monthly" },
    payRate:  { type: Number, default: 0, min: 0 },
    joinDate: { type: String, default: "" },
    status:   { type: String, enum: ["Active", "On Leave", "Inactive"], default: "Active" },
    skills:   { type: String, default: "" },
    equipment:{ type: String, default: "" },
    emergencyContact: { type: String, default: "" },
    notes:    { type: String, default: "" },
  },
  { timestamps: true }
);

const Employee = mongoose.models.Employee || mongoose.model("Employee", employeeSchema);
Employee.ROLES = ROLES;

module.exports = Employee;
