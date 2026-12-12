import ProjectService from "./projectService";
import PaymentService from "./paymentService";
import ClientService from "./clientService";
import EventService from "./eventService";
import TaskService from "./taskService";
import FinanceService from "./financeService";

class DashboardService {
  static async getDashboardStats() {
    try {
      const [projectStats, paymentStats, clientStats, eventStats] = await Promise.all([
        ProjectService.getProjectStats().catch(() => ({})),
        PaymentService.getPaymentStats().catch(() => ({})),
        ClientService.getClientStats().catch(() => ({})),
        EventService.getEventStats().catch(() => ({})),
      ]);

      return {
        projects: projectStats.data || {},
        payments: paymentStats.data?.overview || {},
        clients: clientStats.data || {},
        events: eventStats.data || {},
      };
    } catch (error) {
      console.error("Error fetching dashboard stats:", error);
      throw error;
    }
  }

  static async getRecentProjects(limit = 5) {
    try {
      const response = await ProjectService.getAllProjects(limit, 0, null, "createdAt", "DESC");
      return response.data || [];
    } catch (error) {
      console.error("Error fetching recent projects:", error);
      return [];
    }
  }

  static async getPendingPayments() {
    try {
      const response = await PaymentService.getPendingPayments();
      return response.data || [];
    } catch (error) {
      console.error("Error fetching pending payments:", error);
      return [];
    }
  }

  static async getUpcomingEvents(limit = 5) {
    try {
      const response = await EventService.getAllEvents(
        limit,
        0,
        null,
        "Scheduled",
        "eventDate",
        "ASC"
      );
      return response.data || [];
    } catch (error) {
      console.error("Error fetching upcoming events:", error);
      return [];
    }
  }

  static async getActiveClients() {
    try {
      const response = await ClientService.getAllClients(50, 0, "Active", "clientName", "ASC");
      return response.data || [];
    } catch (error) {
      console.error("Error fetching active clients:", error);
      return [];
    }
  }

  static async getDeadlines() {
    const [overdue, week, stats] = await Promise.all([
      TaskService.list({ due: "overdue", limit: 10 }),
      TaskService.list({ due: "week", status: "open", limit: 10 }),
      TaskService.stats(),
    ]);
    return { overdue: overdue.data || [], week: week.data || [], stats: stats.data || {} };
  }

  static async getDashboardOverview() {
    try {
      const [stats, recentProjects, pendingPayments, upcomingEvents, activeClients, deadlines, finance] =
        await Promise.allSettled([
          DashboardService.getDashboardStats(),
          DashboardService.getRecentProjects(),
          DashboardService.getPendingPayments(),
          DashboardService.getUpcomingEvents(),
          DashboardService.getActiveClients(),
          DashboardService.getDeadlines(),
          FinanceService.summary(),
        ]);

      return {
        stats: stats.status === "fulfilled" ? stats.value : {},
        recentProjects: recentProjects.status === "fulfilled" ? recentProjects.value : [],
        pendingPayments: pendingPayments.status === "fulfilled" ? pendingPayments.value : [],
        upcomingEvents: upcomingEvents.status === "fulfilled" ? upcomingEvents.value : [],
        activeClients: activeClients.status === "fulfilled" ? activeClients.value : [],
        deadlines: deadlines.status === "fulfilled" ? deadlines.value : { overdue: [], week: [], stats: {} },
        finance: finance.status === "fulfilled" ? finance.value.data : null,
      };
    } catch (error) {
      console.error("Error fetching dashboard overview:", error);
      throw error;
    }
  }
}

export default DashboardService;
