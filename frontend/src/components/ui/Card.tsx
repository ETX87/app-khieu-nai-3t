import type { HTMLAttributes, ReactNode } from "react";

interface CardProps extends Omit<HTMLAttributes<HTMLDivElement>, "title"> {
  title?: ReactNode;
  actions?: ReactNode;
}

// v1.090 giao dien Apple: the trang bo 20px + bong mem (class .card cua demo), tieu de 17px dam.
export function Card({ title, actions, children, className = "", ...rest }: CardProps) {
  return (
    <div className={`card ${className}`} {...rest}>
      {(title || actions) && (
        <h3 className="card-h">
          {title && <span className="card-t">{title}</span>}
          <span className="sp" />
          {actions && <span className="card-a">{actions}</span>}
        </h3>
      )}
      {children}
    </div>
  );
}
