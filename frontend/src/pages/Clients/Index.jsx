import { useEffect, useState } from "react";
import { Plus, Trash2, Edit2, Search, Users, Mail, Phone, MapPin, X } from "lucide-react";
import ClientService from "../../services/clientService";
import ProjectService from "../../services/projectService";

const STATUS_BADGE = {
  Active: "badge badge-green",
  Potential: "badge badge-blue",
  Inactive: "badge badge-gray",
};

const BLANK_FORM = {
  clientName: "", email: "", phone: "", address: "",
  city: "", state: "", zipCode: "", gstNumber: "", status: "Active", notes: "",
};

function clientKey(client) {
  return [client.email, client.phone, client.name || client.clientName]
    .map((value) => String(value || "").trim().toLowerCase())
    .filter(Boolean)
    .join("|");
}

function sumProjectField(projects, field) {
  return projects.reduce((total, project) => total + Number(project[field] || 0), 0);
}

function mergeClientData(clientRows, projectRows) {
  const projectGroups = new Map();

  projectRows.forEach((project) => {
    const key = clientKey(project);
    if (!key) return;

    if (!projectGroups.has(key)) {
      projectGroups.set(key, []);
    }

    projectGroups.get(key).push(project);
  });

  const merged = [];
  const seenKeys = new Set();

  clientRows.forEach((client) => {
    const key = clientKey(client);
    const linkedProjects = projectGroups.get(key) || [];

    merged.push({
      ...client,
      name: client.name || client.clientName,
      clientName: client.name || client.clientName,
      projects: linkedProjects,
      totalProjects: client.totalProjects || linkedProjects.length,
      totalRevenue: client.totalRevenue || sumProjectField(linkedProjects, "totalAmount"),
      pendingAmount: client.pendingAmount || sumProjectField(linkedProjects, "balance"),
      source: "client",
    });

    if (key) seenKeys.add(key);
  });

  projectGroups.forEach((linkedProjects, key) => {
    if (seenKeys.has(key)) return;

    const first = linkedProjects[0] || {};
    merged.push({
      _id: `project-client:${key}`,
      name: first.clientName || "Project Client",
      clientName: first.clientName || "Project Client",
      email: first.email || "",
      phone: first.phone || "",
      address: first.address || "",
      city: first.city || "",
      state: first.state || "",
      zipCode: first.zipCode || "",
      gst: first.gst || "",
      status: "Active",
      totalProjects: linkedProjects.length,
      totalRevenue: sumProjectField(linkedProjects, "totalAmount"),
      pendingAmount: sumProjectField(linkedProjects, "balance"),
      notes: first.notes || "",
      projects: linkedProjects,
      source: "project",
    });
  });

  return merged.sort((a, b) => String(a.name || a.clientName || "").localeCompare(String(b.name || b.clientName || "")));
}

function buildClientStats(rows) {
  return rows.reduce((acc, client) => {
    acc.totalClients += 1;
    acc.totalRevenue += Number(client.totalRevenue || 0);
    acc.pendingAmount += Number(client.pendingAmount || 0);

    if (client.status === "Active") acc.activeClients += 1;
    if (client.status === "Inactive") acc.inactiveClients += 1;
    if (client.status === "Potential") acc.potentialClients += 1;

    return acc;
  }, {
    totalClients: 0,
    activeClients: 0,
    inactiveClients: 0,
    potentialClients: 0,
    totalRevenue: 0,
    pendingAmount: 0,
  });
}

export default function Clients() {
  const [clients, setClients] = useState([]);
  const [stats, setStats] = useState(null);
  const [selectedClientId, setSelectedClientId] = useState(null);
  const [selectedClient, setSelectedClient] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [filterStatus, setFilterStatus] = useState("all");
  const [sortBy, setSortBy] = useState("createdAt");
  const [formData, setFormData] = useState(BLANK_FORM);

  useEffect(() => {
    fetchClients();
  }, [filterStatus, sortBy]);

  const selectClient = (client) => {
    const clientId = client._id || client.id;
    setSelectedClientId(clientId);
    setSelectedClient(client);
  };

  const fetchClients = async () => {
    try {
      setLoading(true);
      const [clientRes, projectRes] = await Promise.all([
        ClientService.getAllClients(50, 0, filterStatus !== "all" ? filterStatus : null, sortBy, "DESC"),
        ProjectService.getAllProjects(1000, 0, null, "createdAt", "DESC"),
      ]);

      const mergedClients = mergeClientData(clientRes.data || [], projectRes.data || []);
      setClients(mergedClients);
      setStats(buildClientStats(mergedClients));
      setError(null);

      if (mergedClients.length > 0) {
        selectClient(mergedClients[0]);
      } else {
        setSelectedClient(null);
        setSelectedClientId(null);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = async (e) => {
    e.preventDefault();
    if (searchTerm.trim().length < 2) return;

    try {
      setLoading(true);
      const [clientRes, projectRes] = await Promise.all([
        ClientService.searchClients(searchTerm),
        ProjectService.searchProjects(searchTerm, 1000, 0),
      ]);

      const mergedClients = mergeClientData(clientRes.data || [], projectRes.data || []);
      setClients(mergedClients);
      setStats(buildClientStats(mergedClients));

      if (mergedClients.length > 0) {
        selectClient(mergedClients[0]);
      } else {
        setSelectedClient(null);
        setSelectedClientId(null);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!formData.clientName || !formData.email || !formData.phone) {
      alert("Name, email, and phone are required");
      return;
    }

    try {
      editingId
        ? await ClientService.updateClient(editingId, formData)
        : await ClientService.createClient(formData);

      resetForm();
      setShowForm(false);
      fetchClients();
    } catch (err) {
      alert("Error: " + err.message);
    }
  };

  const handleEdit = (client) => {
    setFormData({
      clientName: client.name || client.clientName,
      email: client.email,
      phone: client.phone,
      address: client.address,
      city: client.city,
      state: client.state,
      zipCode: client.zipCode,
      gstNumber: client.gst || client.gstNumber,
      status: client.status,
      notes: client.notes,
    });
    setEditingId(client._id || client.id);
    setShowForm(true);
  };

  const handleDelete = async (id) => {
    if (!confirm("Delete this client?")) return;

    try {
      await ClientService.deleteClient(id);
      fetchClients();
    } catch (err) {
      alert("Error: " + err.message);
    }
  };

  const resetForm = () => {
    setFormData(BLANK_FORM);
    setEditingId(null);
  };

  return (
    <div>
      <div className="page-header" style={{ display:"flex", alignItems:"center", justifyContent:"space-between" }}>
        <div>
          <h1 className="page-title">Clients</h1>
          <p className="page-subtitle">Manage your client relationships</p>
        </div>
        <button className="btn btn-primary" onClick={() => { setShowForm(!showForm); resetForm(); }}>
          {showForm ? <X size={15} /> : <Plus size={15} />}
          {showForm ? "Close" : "New Client"}
        </button>
      </div>

      {stats && (
        <div className="stats-grid" style={{ marginBottom:24 }}>
          {[
            { label:"Total Clients", value: stats.totalClients  || 0, color:"blue",   icon: Users },
            { label:"Active",        value: stats.activeClients || 0, color:"green",  icon: Users },
            { label:"Potential",     value: stats.potentialClients || 0, color:"cyan", icon: Users },
            { label:"Inactive",      value: stats.inactiveClients || 0, color:"gray",  icon: Users },
          ].map(({ label, value, color, icon: Icon }) => (
            <div key={label} className={`stat-card ${color}`}>
              <div className="stat-label">
                {label}
                <div className={`stat-icon ${color}`}><Icon size={14} /></div>
              </div>
              <div className="stat-value" style={{ color: {blue:"#60a5fa",green:"#4ade80",cyan:"#22d3ee",gray:"#94a3b8"}[color] }}>
                {value}
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="filters-bar">
        <form onSubmit={handleSearch} className="search-input-wrap" style={{ maxWidth:400, flex:1 }}>
          <Search size={14} className="si" />
          <input
            placeholder="Search clients, email, phone…"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </form>
        {searchTerm && (
          <button className="btn btn-ghost btn-sm" onClick={() => { setSearchTerm(""); fetchClients(); }}>
            <X size={12} /> Clear
          </button>
        )}
        <button className="btn btn-primary btn-sm" onClick={handleSearch}><Search size={13} /> Search</button>
        <select className="form-select" style={{ width:"auto" }} value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)}>
          <option value="all">All Status</option>
          <option value="Active">Active</option>
          <option value="Potential">Potential</option>
          <option value="Inactive">Inactive</option>
        </select>
        <select className="form-select" style={{ width:"auto" }} value={sortBy} onChange={(e) => setSortBy(e.target.value)}>
          <option value="createdAt">Newest</option>
          <option value="clientName">Name A–Z</option>
          <option value="city">City</option>
        </select>
      </div>

      {showForm && (
        <div className="card" style={{ marginBottom:24 }}>
          <div className="card-header">
            <span className="card-title">{editingId ? "Edit Client" : "Add New Client"}</span>
            <button className="btn btn-ghost btn-sm" type="button" onClick={() => { resetForm(); setShowForm(false); }}>
              <X size={13} /> Cancel
            </button>
          </div>
          <form onSubmit={handleSubmit}>
            <div className="three-col" style={{ marginBottom:16 }}>
              {[
                { label:"Client Name *", name:"clientName", type:"text", ph:"Full name", required:true },
                { label:"Email *",       name:"email",      type:"email", ph:"Email address", required:true },
                { label:"Phone *",       name:"phone",      type:"tel",   ph:"Phone number", required:true },
                { label:"Address",       name:"address",    type:"text",  ph:"Street address" },
                { label:"City",          name:"city",       type:"text",  ph:"City" },
                { label:"State",         name:"state",      type:"text",  ph:"State" },
                { label:"Zip Code",      name:"zipCode",    type:"text",  ph:"Zip / PIN code" },
                { label:"GST Number",    name:"gstNumber",  type:"text",  ph:"GST (optional)" },
              ].map(({ label, name, type, ph, required }) => (
                <div key={name} className="form-group">
                  <label className="form-label">{label}</label>
                  <input className="form-input" type={type} name={name} value={formData[name]} onChange={handleInputChange} placeholder={ph} required={required} />
                </div>
              ))}
              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="form-select" name="status" value={formData.status} onChange={handleInputChange}>
                  {["Active","Potential","Inactive"].map((status) => <option key={status}>{status}</option>)}
                </select>
              </div>
            </div>
            <div className="form-group" style={{ marginBottom:20 }}>
              <label className="form-label">Notes</label>
              <textarea className="form-textarea" name="notes" value={formData.notes} onChange={handleInputChange} placeholder="Additional notes…" />
            </div>
            <div style={{ display:"flex", gap:10 }}>
              <button type="submit" className="btn btn-primary">{editingId ? "Update Client" : "Add Client"}</button>
              <button type="button" className="btn btn-ghost" onClick={() => { resetForm(); setShowForm(false); }}>Cancel</button>
            </div>
          </form>
        </div>
      )}

      {error && (
        <div style={{ background:"rgba(239,68,68,0.08)", border:"1px solid rgba(239,68,68,0.25)", borderRadius:12, padding:"12px 16px", color:"#f87171", marginBottom:16, fontSize:13 }}>
          {error}
        </div>
      )}

      <div className="content-grid" style={{ alignItems:"start" }}>
        <div className="card" style={{ padding:0, overflow:"hidden" }}>
          <div className="card-header" style={{ padding:"20px 24px 16px" }}>
            <span className="card-title">Client Directory</span>
            <span style={{ fontSize:12, color:"var(--text-muted)" }}>{clients.length} records</span>
          </div>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Client Name</th>
                  <th>Email</th>
                  <th>Phone</th>
                  <th>City</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr><td colSpan="6" style={{ textAlign:"center", padding:"32px 16px", color:"var(--text-muted)" }}>Loading…</td></tr>
                ) : clients.length > 0 ? (
                  clients.map((client) => {
                    const clientId = client._id || client.id;
                    const isSelected = selectedClientId === clientId;

                    return (
                      <tr
                        key={clientId}
                        onClick={() => selectClient(client)}
                        style={{ cursor:"pointer", background: isSelected ? "rgba(59,130,246,0.08)" : "transparent" }}
                      >
                        <td>
                          <div style={{ display:"flex", alignItems:"center", gap:10 }}>
                            <div style={{ width:32, height:32, borderRadius:"50%", background:"linear-gradient(135deg,#a855f7,#6366f1)", display:"flex", alignItems:"center", justifyContent:"center", fontWeight:700, fontSize:12, flexShrink:0 }}>
                              {((client.name || client.clientName || "?")[0] || "?").toUpperCase()}
                            </div>
                            <span style={{ fontWeight:600 }}>{client.name || client.clientName}</span>
                            {client.source === "project" && <span className="badge badge-blue">History</span>}
                          </div>
                        </td>
                        <td style={{ color:"var(--text-secondary)", fontSize:13 }}>
                          <div style={{ display:"flex", alignItems:"center", gap:6 }}>
                            <Mail size={13} style={{ color:"var(--text-muted)", flexShrink:0 }} />{client.email}
                          </div>
                        </td>
                        <td style={{ color:"var(--text-secondary)", fontSize:13 }}>
                          <div style={{ display:"flex", alignItems:"center", gap:6 }}>
                            <Phone size={13} style={{ color:"var(--text-muted)", flexShrink:0 }} />{client.phone}
                          </div>
                        </td>
                        <td style={{ color:"var(--text-muted)", fontSize:13 }}>
                          <div style={{ display:"flex", alignItems:"center", gap:6 }}>
                            <MapPin size={13} style={{ color:"var(--text-muted)", flexShrink:0 }} />{client.city || "—"}
                          </div>
                        </td>
                        <td><span className={STATUS_BADGE[client.status] || "badge badge-gray"}>{client.status}</span></td>
                        <td onClick={(e) => e.stopPropagation()}>
                          {client.source === "project" ? (
                            <span className="badge badge-blue">Project history</span>
                          ) : (
                            <div style={{ display:"flex", gap:12, alignItems:"center" }}>
                              <button onClick={() => handleEdit(client)} title="Edit" style={{ color:"#60a5fa", background:"none", border:"none", cursor:"pointer", padding:4 }}>
                                <Edit2 size={15} />
                              </button>
                              <button onClick={() => handleDelete(client._id || client.id)} title="Delete" style={{ color:"#f87171", background:"none", border:"none", cursor:"pointer", padding:4 }}>
                                <Trash2 size={15} />
                              </button>
                            </div>
                          )}
                        </td>
                      </tr>
                    );
                  })
                ) : (
                  <tr>
                    <td colSpan="6">
                      <div className="empty-state"><Users size={32} /><p>No clients found</p></div>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <span className="card-title">Client Details</span>
            {selectedClient && <span className="badge badge-blue">{selectedClient.projects?.length || 0} projects</span>}
          </div>

          {selectedClient ? (
            <div className="space-y-5">
              <div style={{ display:"flex", alignItems:"center", gap:14 }}>
                <div style={{ width:52, height:52, borderRadius:"50%", background:"linear-gradient(135deg,#3b82f6,#a855f7)", display:"flex", alignItems:"center", justifyContent:"center", fontWeight:800, fontSize:18 }}>
                  {((selectedClient.name || selectedClient.clientName || "?")[0] || "?").toUpperCase()}
                </div>
                <div>
                  <h3 style={{ fontSize:20, fontWeight:700 }}>{selectedClient.name || selectedClient.clientName}</h3>
                  <p style={{ color:"var(--text-secondary)", fontSize:13 }}>{selectedClient.email || "No email"}</p>
                </div>
                <span className={STATUS_BADGE[selectedClient.status] || "badge badge-gray"} style={{ marginLeft:"auto" }}>{selectedClient.status}</span>
              </div>

              <div className="three-col" style={{ gridTemplateColumns:"repeat(3,1fr)" }}>
                <div className="stat-card blue">
                  <div className="stat-label">Projects<div className="stat-icon blue"><Users size={14} /></div></div>
                  <div className="stat-value" style={{ color:"#60a5fa" }}>{selectedClient.totalProjects || 0}</div>
                </div>
                <div className="stat-card green">
                  <div className="stat-label">Revenue<div className="stat-icon green"><Users size={14} /></div></div>
                  <div className="stat-value" style={{ color:"#4ade80" }}>₹{Number(selectedClient.totalRevenue || 0).toLocaleString()}</div>
                </div>
                <div className="stat-card yellow">
                  <div className="stat-label">Pending<div className="stat-icon yellow"><Users size={14} /></div></div>
                  <div className="stat-value" style={{ color:"#facc15" }}>₹{Number(selectedClient.pendingAmount || 0).toLocaleString()}</div>
                </div>
              </div>

              <div className="card" style={{ padding:16, background:"rgba(255,255,255,0.02)" }}>
                <div style={{ display:"grid", gap:10 }}>
                  <div style={{ display:"flex", justifyContent:"space-between", color:"var(--text-secondary)", fontSize:13 }}><span>Phone</span><span>{selectedClient.phone || "—"}</span></div>
                  <div style={{ display:"flex", justifyContent:"space-between", color:"var(--text-secondary)", fontSize:13 }}><span>City</span><span>{selectedClient.city || "—"}</span></div>
                  <div style={{ display:"flex", justifyContent:"space-between", color:"var(--text-secondary)", fontSize:13 }}><span>State</span><span>{selectedClient.state || "—"}</span></div>
                  <div style={{ display:"flex", justifyContent:"space-between", color:"var(--text-secondary)", fontSize:13 }}><span>GST</span><span>{selectedClient.gst || "—"}</span></div>
                </div>
              </div>

              <div>
                <div className="card-header" style={{ marginBottom:12 }}>
                  <span className="card-title">Linked Projects</span>
                  <span style={{ fontSize:12, color:"var(--text-muted)" }}>{selectedClient.projects?.length || 0} matched</span>
                </div>

                <div className="list-items">
                  {selectedClient.projects?.length > 0 ? (
                    selectedClient.projects.slice(0, 5).map((project) => (
                      <div key={project._id || project.id} className="list-item">
                        <div style={{ display:"flex", justifyContent:"space-between", gap:10, alignItems:"flex-start" }}>
                          <div>
                            <div style={{ fontWeight:600, fontSize:14 }}>{project.projectName}</div>
                            <div style={{ fontSize:12, color:"var(--text-muted)", marginTop:4 }}>{project.eventType || "Project"}</div>
                          </div>
                          <span className={STATUS_BADGE[project.status] || "badge badge-gray"}>{project.status}</span>
                        </div>
                        <div style={{ display:"flex", gap:16, marginTop:8, fontSize:12, color:"var(--text-muted)" }}>
                          <span>₹{Number(project.totalAmount || 0).toLocaleString()}</span>
                          <span>{project.startDate || "—"}</span>
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="empty-state" style={{ padding:"18px 0" }}>
                      <Users size={28} /><p>No linked projects found</p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          ) : (
            <div className="empty-state">
              <Users size={32} />
              <p>Select a client to view linked projects and totals</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}