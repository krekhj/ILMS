import React from "react";
type Node = React.ReactNode;
export function Heading({
  title,
  hint,
  children,
}: {
  title: string;
  hint?: string;
  children?: Node;
}) {
  return (
    <header>
      <div>
        <h1>{title}</h1>
        {hint && <p>{hint}</p>}
      </div>
      <div className="actions">{children}</div>
    </header>
  );
}
