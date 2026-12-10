import type { ReactNode } from "react";

type Props = {
  title: string;
  eyebrow?: string;
  action?: ReactNode;
  className?: string;
  children: ReactNode;
};

/** Shared glass surface used by CORE panels and management sections. */
export function GlassCard({ title, eyebrow, action, className = "", children }: Props) {
  return (
    <section className={`core-panel ${className}`}>
      <div className="core-panel__head">
        <div>{eyebrow ? <p className="core-eyebrow">{eyebrow}</p> : null}<h2>{title}</h2></div>
        {action}
      </div>
      {children}
    </section>
  );
}
