// tasks.js — dummy tasks. dueInDays is relative to the day you run the seed,
// so there is always a mix of overdue, due-soon and future work.
module.exports = [
  { title: "Cull & colour-grade wedding photos", type: "Photo Editing", projectName: "Sharma-Patel Wedding",       assignee: "Rohit Verma",  priority: "High",   status: "Done",        dueInDays: -20 },
  { title: "Wedding highlight film (5 min)",     type: "Video Editing", projectName: "Sharma-Patel Wedding",       assignee: "Neha Kapoor",  priority: "High",   status: "Review",      dueInDays: -2 },
  { title: "Design 40-page wedding album",       type: "Album Design",  projectName: "Sharma-Patel Wedding",       assignee: "Simran Kaur",  priority: "Medium", status: "In Progress", dueInDays: 5 },
  { title: "Deliver honeymoon album prints",     type: "Delivery",      projectName: "Rahul & Priya — Honeymoon Album", assignee: "Simran Kaur", priority: "Medium", status: "To Do", dueInDays: -4 },
  { title: "Collect balance payment",            type: "Client Follow-up", projectName: "Mehra Reception Night",   assignee: null,           priority: "Urgent", status: "To Do",       dueInDays: 0 },
  { title: "Retouch family portraits",           type: "Photo Editing", projectName: "Joshi Family Portrait",      assignee: "Rohit Verma",  priority: "Low",    status: "In Progress", dueInDays: 3 },
  { title: "Pre-wedding location recce",         type: "Shoot",         projectName: "Joshi Son Engagement",       assignee: "Arjun Mehta",  priority: "Medium", status: "To Do",       dueInDays: 6 },
  { title: "Drone permission for venue",         type: "Admin",         projectName: "Kumar-Shankar Wedding",      assignee: "Vikram Singh", priority: "High",   status: "To Do",       dueInDays: 2 },
  { title: "Annual Day event teaser",            type: "Video Editing", projectName: "Tech Horizon Annual Day 2025", assignee: "Neha Kapoor", priority: "Medium", status: "Done",      dueInDays: -10 },
  { title: "Product launch shot list",           type: "Shoot",         projectName: "Tech Horizon Product Launch", assignee: "Arjun Mehta", priority: "Low",    status: "To Do",       dueInDays: 14 },
  { title: "Service camera sensors",             type: "Equipment",     projectName: null,                         assignee: "Karan Joshi",  priority: "Low",    status: "To Do",       dueInDays: 9 },
];
