import { useState } from "react";
import TaskBoard from "../../components/tasks/TaskBoard";
import TaskStats from "../../components/tasks/TaskStats";

export default function Tasks() {
  const [refreshKey, setRefreshKey] = useState(0);
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Tasks & Deadlines</h1>
        <p className="page-subtitle">Assign work to your team and never miss a delivery date. Drag cards between columns to update status.</p>
      </div>
      <TaskStats refreshKey={refreshKey} />
      <TaskBoard onChange={() => setRefreshKey((k) => k + 1)} />
    </div>
  );
}
