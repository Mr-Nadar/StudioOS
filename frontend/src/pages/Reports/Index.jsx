import { useEffect, useMemo, useState } from "react";
import { BarChart3, TrendingUp, Users, CalendarDays, Wallet, AlertCircle, CheckCircle2 } from "lucide-react";
import ProjectService from "../../services/projectService";
import PaymentService from "../../services/paymentService";
import ClientService from "../../services/clientService";
import EventService from "../../services/eventService";

function MetricCard({ label, value, sub, icon: Icon, color }) {
  return (
    <div className={`stat-card ${color}`}>
      <div className="stat-label">
        {label}
        <div className={`stat-icon ${color}`}><Icon size={14} /></div>
      </div>
      <div className="stat-value" style={{ color: { blue: "#60a5fa", green: "#4ade80", yellow: "#facc15", purple: "#c084fc", cyan: "#22d3ee" }[color] }}>
        {value}
      </div>
      {sub && <div className="stat-sub">{sub}</div>}
    </div>
  );
}

export default function Reports() {
  const [reportData, setReportData] = useState(null);
  const [recentProjects, setRecentProjects] = useState([]);
  const [recentEvents, setRecentEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchReports();
  }, []);

  const fetchReports = async () => {
    try {
      setLoading(true);
      const [projectStatsResponse, paymentStatsResponse, clientStatsResponse, eventStatsResponse, projectsResponse, eventsResponse] = await Promise.all([
        ProjectService.getProjectStats(),
        PaymentService.getPaymentStats(),
        ClientService.getClientStats(),
        EventService.getEventStats(),
        ProjectService.getAllProjects(6, 0, null, "createdAt", "DESC"),
        EventService.getAllEvents(6, 0, null, null, "eventDate", "ASC"),
      ]);

      setReportData({
        projects: projectStatsResponse.data || {},
        payments: paymentStatsResponse.data || {},
        clients: clientStatsResponse.data || {},
        events: eventStatsResponse.data || {},
      });
      setRecentProjects(projectsResponse.data || []);
      setRecentEvents(eventsResponse.data || []);
      setError(null);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const insights = useMemo(() => {
    const projects = reportData?.projects || {};
    const payments = reportData?.payments || {};
    const clients = reportData?.clients || {};
    const events = reportData?.events || {};

    const totalRevenue = Number(projects.totalRevenue || 0);
    const totalPending = Number(projects.totalPending || 0);
    // totalRevenue is the booked value of all projects, which already includes the pending part
    const collectionRate = totalRevenue > 0 ? Math.round(((totalRevenue - totalPending) / totalRevenue) * 100) : 0;

    return {
      totalProjects: projects.totalProjects || 0,
      totalRevenue,
      totalPending,
      activeClients: clients.activeClients || 0,
      totalClients: clients.totalClients || 0,
      upcomingEvents: events.upcomingEvents || 0,
      totalPayments: payments.overview?.totalPayments || 0,
      collectionRate,
    };
  }, [reportData]);

  const paymentModes = reportData?.payments?.byMode || [];
  const maxModeValue = Math.max(1, ...paymentModes.map((mode) => Number(mode.totalAmount || 0)));

  if (loading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center text-gray-400">
        Loading reports...
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold">Reports</h1>
          <p className="mt-2 text-gray-400">View business performance across projects, payments, clients, and events.</p>
        </div>
      </div>

      {error && <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-4 text-red-400">{error}</div>}

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <MetricCard label="Projects" value={insights.totalProjects} sub={`${insights.totalPayments} payments recorded`} icon={BarChart3} color="blue" />
        <MetricCard label="Revenue" value={`₹${Number(insights.totalRevenue).toLocaleString()}`} sub={`${insights.collectionRate}% collected`} icon={Wallet} color="green" />
        <MetricCard label="Clients" value={insights.totalClients} sub={`${insights.activeClients} active clients`} icon={Users} color="purple" />
        <MetricCard label="Upcoming Events" value={insights.upcomingEvents} sub="From the existing Events API" icon={CalendarDays} color="cyan" />
      </div>

      <div className="grid gap-8 xl:grid-cols-[1.1fr_0.9fr]">
        <div className="rounded-2xl border border-slate-800 bg-slate-900 p-6">
          <div className="mb-6 flex items-center justify-between">
            <div>
              <h2 className="text-xl font-semibold">Payment Mix</h2>
              <p className="text-sm text-gray-400">Distribution by payment method from the existing payment stats endpoint.</p>
            </div>
            <span className="text-sm text-gray-400">{paymentModes.length} modes</span>
          </div>

          <div className="space-y-4">
            {paymentModes.length > 0 ? (
              paymentModes.map((mode) => {
                const width = Math.max(8, Math.round((Number(mode.totalAmount || 0) / maxModeValue) * 100));
                return (
                  <div key={mode.paymentMode} className="space-y-2">
                    <div className="flex items-center justify-between text-sm">
                      <span className="font-medium text-white">{mode.paymentMode}</span>
                      <span className="text-gray-400">₹{Number(mode.totalAmount || 0).toLocaleString()}</span>
                    </div>
                    <div className="h-3 rounded-full bg-slate-800">
                      <div className="h-3 rounded-full bg-gradient-to-r from-blue-500 to-cyan-400" style={{ width: `${width}%` }} />
                    </div>
                  </div>
                );
              })
            ) : (
              <div className="rounded-xl border border-dashed border-slate-700 bg-slate-950/60 p-4 text-center text-sm text-gray-400">No payment mode data yet.</div>
            )}
          </div>
        </div>

        <div className="space-y-6">
          <div className="rounded-2xl border border-slate-800 bg-slate-900 p-6">
            <div className="mb-6 flex items-center gap-3">
              <TrendingUp size={18} className="text-green-400" />
              <h2 className="text-xl font-semibold">Operational Snapshot</h2>
            </div>
            <div className="space-y-3">
              {[
                { label: "Pending Amount", value: `₹${Number(insights.totalPending).toLocaleString()}`, color: "#facc15" },
                { label: "Collection Rate", value: `${insights.collectionRate}%`, color: "#4ade80" },
                { label: "Active Clients", value: insights.activeClients, color: "#c084fc" },
                { label: "Upcoming Events", value: insights.upcomingEvents, color: "#22d3ee" },
              ].map((item) => (
                <div key={item.label} className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-950/70 p-4">
                  <span className="text-sm text-gray-400">{item.label}</span>
                  <span className="text-sm font-semibold" style={{ color: item.color }}>{item.value}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-800 bg-slate-900 p-6">
            <div className="mb-6 flex items-center gap-3">
              <CheckCircle2 size={18} className="text-blue-400" />
              <h2 className="text-xl font-semibold">Quick Notes</h2>
            </div>
            <div className="space-y-3 text-sm text-gray-400">
              <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-4">Reports are assembled from the existing Project, Payment, Client, and Event APIs.</div>
              <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-4">No new backend module is required for the current reporting scope.</div>
            </div>
          </div>
        </div>
      </div>

      <div className="grid gap-8 xl:grid-cols-2">
        <div className="rounded-2xl border border-slate-800 bg-slate-900 p-6">
          <div className="mb-6 flex items-center justify-between">
            <h2 className="text-xl font-semibold">Recent Projects</h2>
            <span className="text-sm text-gray-400">Latest 6</span>
          </div>
          <div className="space-y-3">
            {recentProjects.length > 0 ? (
              recentProjects.map((project) => (
                <div key={project._id || project.id} className="rounded-xl border border-slate-800 bg-slate-950/70 p-4">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <p className="font-medium text-white">{project.projectName}</p>
                      <p className="text-sm text-gray-400">{project.clientName}</p>
                    </div>
                    <span className="rounded-full bg-slate-800 px-3 py-1 text-xs text-gray-300">{project.status}</span>
                  </div>
                </div>
              ))
            ) : (
              <div className="rounded-xl border border-dashed border-slate-700 bg-slate-950/60 p-4 text-center text-sm text-gray-400">No project records yet.</div>
            )}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-slate-900 p-6">
          <div className="mb-6 flex items-center justify-between">
            <h2 className="text-xl font-semibold">Upcoming Events</h2>
            <span className="text-sm text-gray-400">Latest 6</span>
          </div>
          <div className="space-y-3">
            {recentEvents.length > 0 ? (
              recentEvents.map((event) => (
                <div key={event._id || event.id} className="rounded-xl border border-slate-800 bg-slate-950/70 p-4">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <p className="font-medium text-white">{event.eventName}</p>
                      <p className="text-sm text-gray-400">{event.venue || "Venue pending"}</p>
                    </div>
                    <span className="rounded-full bg-slate-800 px-3 py-1 text-xs text-gray-300">{event.eventDate}</span>
                  </div>
                </div>
              ))
            ) : (
              <div className="rounded-xl border border-dashed border-slate-700 bg-slate-950/60 p-4 text-center text-sm text-gray-400">No event records yet.</div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
