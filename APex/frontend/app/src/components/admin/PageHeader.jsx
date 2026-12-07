import { Link } from "react-router-dom";

export function PageHeader({ title, description, action, actionLabel }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3 mb-8">
      <div>
        <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-ink">
          {title}
        </h2>
        <span className="h-1 w-12 rounded-full bg-primary mt-3 block" />
        {description && <p className="mt-2 text-sm text-muted">{description}</p>}
      </div>
      {action && (
        <Link
          to={action}
          className="inline-flex items-center gap-2 rounded-lg bg-primary px-6 py-3 text-sm font-semibold text-white transition hover:bg-primary-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          {actionLabel ?? "Ir"}
          <span className="ml-1">→</span>
        </Link>
      )}
    </div>
  );
}
