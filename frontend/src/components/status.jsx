import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

const STATUS_LABEL = { TODO: "To do", IN_PROGRESS: "In progress", DONE: "Done" };
const STATUS_CLASS = {
  TODO: "bg-info/15 text-info",
  IN_PROGRESS: "bg-warning/15 text-warning",
  DONE: "bg-success/15 text-success",
};

const PRIORITY_CLASS = {
  LOW: "bg-muted text-muted-foreground",
  MEDIUM: "bg-warning/15 text-warning",
  HIGH: "bg-destructive/10 text-destructive",
};

const ROLE_CLASS = {
  ADMIN: "bg-primary/10 text-primary",
  MANAGER: "bg-warning/15 text-warning",
  USER: "bg-muted text-muted-foreground",
};

export function StatusBadge({ status, className }) {
  return (
    <Badge variant="outline" className={cn("border-transparent", STATUS_CLASS[status], className)}>
      {STATUS_LABEL[status] ?? status}
    </Badge>
  );
}

export function PriorityBadge({ priority, className }) {
  return (
    <Badge
      variant="outline"
      className={cn("border-transparent", PRIORITY_CLASS[priority], className)}
    >
      {priority}
    </Badge>
  );
}

export function RoleBadge({ role, className }) {
  return (
    <Badge variant="outline" className={cn("border-transparent", ROLE_CLASS[role], className)}>
      {role}
    </Badge>
  );
}
