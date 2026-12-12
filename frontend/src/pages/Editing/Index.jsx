import { useState } from "react";
import TaskBoard from "../../components/tasks/TaskBoard";
import TaskStats from "../../components/tasks/TaskStats";
import { EDITING_TYPES } from "../../services/taskService";

export default function Editing() {
  const [refreshKey, setRefreshKey] = useState(0);
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Editing & Deliveries</h1>
        <p className="page-subtitle">Post-production pipeline — photo & video editing, album design and final deliveries.</p>
      </div>
      <TaskStats types={EDITING_TYPES} refreshKey={refreshKey} />
      <TaskBoard
        types={EDITING_TYPES}
        onChange={() => setRefreshKey((k) => k + 1)}
        emptyHint="No editing work yet — add a task for a project's photos, film or album."
      />
    </div>
  );
}
