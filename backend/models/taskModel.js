const mongoose = require("mongoose");

const TASK_TYPES = [
  "Shoot",
  "Photo Editing",
  "Video Editing",
  "Album Design",
  "Delivery",
  "Client Follow-up",
  "Equipment",
  "Admin",
  "Other",
];

const TASK_STATUSES = ["To Do", "In Progress", "Review", "Done"];

const taskSchema = new mongoose.Schema(
  {
    title:       { type: String, required: true, trim: true },
    description: { type: String, default: "" },
    type:        { type: String, enum: TASK_TYPES, default: "Other" },
    projectId:   { type: mongoose.Schema.Types.ObjectId, ref: "Project", default: null },
    assignedTo:  { type: mongoose.Schema.Types.ObjectId, ref: "Employee", default: null },
    priority:    { type: String, enum: ["Low", "Medium", "High", "Urgent"], default: "Medium" },
    status:      { type: String, enum: TASK_STATUSES, default: "To Do" },
    startDate:   { type: String, default: "" },
    dueDate:     { type: String, required: true },
    completedAt: { type: String, default: "" },
    notes:       { type: String, default: "" },
  },
  { timestamps: true }
);

taskSchema.index({ status: 1, dueDate: 1 });
taskSchema.index({ assignedTo: 1 });
taskSchema.index({ projectId: 1 });

const Task = mongoose.models.Task || mongoose.model("Task", taskSchema);
Task.TYPES = TASK_TYPES;
Task.STATUSES = TASK_STATUSES;

module.exports = Task;
