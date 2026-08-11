export default function Spinner({ label = "Loading..." }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-16 text-muted-foreground">
      <span className="size-7 animate-spin rounded-full border-[2.5px] border-muted border-t-primary" />
      <span className="text-sm">{label}</span>
    </div>
  );
}
