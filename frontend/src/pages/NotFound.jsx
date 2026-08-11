import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="flex flex-col items-center gap-3 py-20 text-center">
      <h1 className="text-2xl font-semibold tracking-tight">404 — Page not found</h1>
      <Button asChild variant="outline" className="mt-2">
        <Link to="/">Back to dashboard</Link>
      </Button>
    </div>
  );
}
