import api from "./api";
import { resource } from "./resource";

export const TASK_TYPES = [
  "Shoot", "Photo Editing", "Video Editing", "Album Design", "Delivery",
  "Client Follow-up", "Equipment", "Admin", "Other",
];
export const EDITING_TYPES = ["Photo Editing", "Video Editing", "Album Design", "Delivery"];
export const TASK_STATUSES = ["To Do", "In Progress", "Review", "Done"];
export const PRIORITIES = ["Low", "Medium", "High", "Urgent"];

const TaskService = {
  ...resource("/tasks"),
  stats: (params = {}) => api.get("/tasks/stats", { params }).then((r) => r.data),
  setStatus: (id, status) => api.patch(`/tasks/${id}/status`, { status }).then((r) => r.data),
};

export default TaskService;
