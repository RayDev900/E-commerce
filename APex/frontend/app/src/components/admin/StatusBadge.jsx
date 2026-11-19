// Clases completas (Tailwind no puede generar clases interpoladas en runtime)
const STYLES = {
  PENDING: "border-warning/30 bg-warning/5 text-warning",
  PAID: "border-primary/30 bg-primary/5 text-primary",
  PREPARING: "border-primary/30 bg-primary/5 text-primary",
  READY_OR_SHIPPED: "border-accent/30 bg-accent/5 text-accent",
  DELIVERED: "border-success/30 bg-success/5 text-success",
  CANCELLED: "border-danger/30 bg-danger/5 text-danger",
  ACTIVE: "border-success/30 bg-success/5 text-success",
  INACTIVE: "border-danger/30 bg-danger/5 text-danger",
  ADMIN: "border-gaming/30 bg-gaming/5 text-gaming",
  SUPER_ADMIN: "border-gaming/30 bg-gaming/5 text-gaming",
  STAFF: "border-primary/30 bg-primary/5 text-primary",
  CUSTOMER: "border-border bg-light text-muted",
};

const LABELS = {
  PENDING: "Pendiente",
  PAID: "Pagado",
  PREPARING: "En preparación",
  READY_OR_SHIPPED: "En camino",
  DELIVERED: "Entregado",
  CANCELLED: "Cancelado",
  ACTIVE: "Activo",
  INACTIVE: "Inactivo",
  ADMIN: "Administrador",
  SUPER_ADMIN: "Super admin",
  STAFF: "Staff",
  CUSTOMER: "Cliente",
};

export function StatusBadge({ status }) {
  const style = STYLES[status] ?? "border-border bg-light text-muted";
  const label = LABELS[status] ?? status;
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold ${style}`}>
      <span className="h-1.5 w-1.5 rounded-full bg-current" />
      {label}
    </span>
  );
}
