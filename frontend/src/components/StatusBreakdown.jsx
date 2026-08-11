const SEGMENTS = [
  { key: "TODO", label: "To do", bar: "bg-info", dot: "bg-info" },
  { key: "IN_PROGRESS", label: "In progress", bar: "bg-warning", dot: "bg-warning" },
  { key: "DONE", label: "Done", bar: "bg-success", dot: "bg-success" },
];

export default function StatusBreakdown({ counts }) {
  const total = counts.TODO + counts.IN_PROGRESS + counts.DONE;

  return (
    <div className="rounded-lg border bg-card p-5">
      <h3 className="mb-4 text-sm font-semibold">Task status</h3>
      {total === 0 ? (
        <p className="text-sm text-muted-foreground">No tasks yet.</p>
      ) : (
        <>
          <div
            className="flex h-5 w-full gap-0.5 overflow-hidden rounded bg-muted"
            role="img"
            aria-label={SEGMENTS.map((s) => `${s.label}: ${counts[s.key]}`).join(", ")}
          >
            {SEGMENTS.filter((s) => counts[s.key] > 0).map((s) => (
              <div
                key={s.key}
                className={`h-full ${s.bar}`}
                style={{ width: `${(counts[s.key] / total) * 100}%` }}
                title={`${s.label}: ${counts[s.key]}`}
              />
            ))}
          </div>
          <ul className="mt-4 flex flex-wrap gap-x-5 gap-y-2">
            {SEGMENTS.map((s) => (
              <li key={s.key} className="flex items-center gap-1.5 text-sm text-muted-foreground">
                <span className={`size-2 rounded-full ${s.dot}`} />
                {s.label}
                <strong className="font-mono font-medium text-foreground">{counts[s.key]}</strong>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
