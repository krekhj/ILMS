import styles from "./Modal.module.css";
import { X } from "lucide-react";
import React from "react";
type Node = React.ReactNode;
export function Modal({
  title,
  close,
  children,
}: {
  title: string;
  close: () => void;
  children: Node;
}) {
  return (
    <div
      className={styles.overlay}
      onKeyDown={(e) => {
        if (e.key === "Escape") close();
      }}
    >
      <section
        className={"panel " + styles.modal}
        role="dialog"
        aria-modal
        aria-label={title}
      >
        <div className="between">
          <h2>{title}</h2>
          <button
            type="button"
            className="link"
            aria-label="Закрыть"
            onClick={close}
          >
            <X size={20} />
          </button>
        </div>
        {children}
      </section>
    </div>
  );
}
