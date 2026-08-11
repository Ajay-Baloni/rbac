export default function ProjectBarChart({ projects, title = "Tasks by project" }) {
  const rows = [...projects]
    .sort((a, b) => (b.taskCount ?? 0) - (a.taskCount ?? 0))
    .slice(0, 6);
  const max = Math.max(1, ...rows.map((p) => p.taskCount ?? 0));

  return (
    <div className="rounded-lg border bg-card p-5">
      <h3 className="mb-4 text-sm font-semibold">{title}</h3>
      {rows.length === 0 ? (
        <p className="text-sm text-muted-foreground">No projects yet.</p>
      ) : (
        <div className="flex flex-col gap-3">
          {rows.map((p) => (
            <div key={p.id}>
              <div className="mb-1 flex items-baseline justify-between gap-3 text-sm">
                <span className="truncate font-medium">{p.name}</span>
                <strong className="shrink-0 font-mono font-medium text-muted-foreground">
                  {p.taskCount ?? 0}
                </strong>
              </div>
              <div className="h-2.5 overflow-hidden rounded bg-muted">
                <div
                  className="h-full min-w-[3px] rounded bg-primary"
                  style={{ width: `${((p.taskCount ?? 0) / max) * 100}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
