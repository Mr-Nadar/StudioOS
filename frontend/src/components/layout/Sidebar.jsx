import {
  LayoutDashboard,
  FolderOpen,
  Users,
  Wallet,
  Film,
  Calendar,
  BarChart3,
  Settings,
  ListChecks,
  UserCog,
  PiggyBank,
  PartyPopper,
} from "lucide-react";
import { NavLink } from "react-router-dom";

const menu = [
  { title: "Dashboard", path: "/",          icon: LayoutDashboard },
  { section: "Work" },
  { title: "Projects",  path: "/projects",  icon: FolderOpen },
  { title: "Clients",   path: "/clients",   icon: Users },
  { title: "Events",    path: "/events",    icon: PartyPopper },
  { title: "Calendar",  path: "/calendar",  icon: Calendar },
  { section: "Team" },
  { title: "Tasks",     path: "/tasks",     icon: ListChecks },
  { title: "Editing",   path: "/editing",   icon: Film },
  { title: "Team",      path: "/team",      icon: UserCog },
  { section: "Money" },
  { title: "Payments",  path: "/payments",  icon: Wallet },
  { title: "Finance",   path: "/finance",   icon: PiggyBank },
  { title: "Reports",   path: "/reports",   icon: BarChart3 },
  { section: "" },
  { title: "Settings",  path: "/settings",  icon: Settings },
];

export default function Sidebar() {
  return (
    <aside className="sidebar">

      <div className="sidebar-logo">
        <span style={{ fontSize: 20 }}>📸</span>
        <span>StudioOS</span>
      </div>

      <nav className="sidebar-nav">
        {menu.map((item, i) => {
          if (item.section !== undefined) {
            return <div key={`s${i}`} className="nav-section">{item.section}</div>;
          }
          const Icon = item.icon;
          return (
            <NavLink
              key={item.title}
              to={item.path}
              end={item.path === "/"}
              className={({ isActive }) =>
                `nav-item${isActive ? " active" : ""}`
              }
            >
              <Icon size={16} />
              {item.title}
            </NavLink>
          );
        })}
      </nav>

    </aside>
  );
}