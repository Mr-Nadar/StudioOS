import api from "./api";
import { resource } from "./resource";

export const ROLES = [
  "Photographer", "Videographer", "Cinematographer", "Editor", "Album Designer",
  "Drone Operator", "Assistant", "Manager", "Other",
];
export const PAY_TYPES = ["Monthly", "Per Event", "Per Day"];
export const EMPLOYEE_STATUSES = ["Active", "On Leave", "Inactive"];

const TeamService = {
  ...resource("/employees"),
  stats: () => api.get("/employees/stats").then((r) => r.data),
};

export default TeamService;
