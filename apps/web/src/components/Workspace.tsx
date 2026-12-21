import type { ReactNode } from "react";

type Props = {
  className: string;
  children: ReactNode;
  panel: ReactNode;
};

export default function Workspace({ className, children, panel }: Props) {
  return (
    <div className="workspace">
      <section className={className}>{children}</section>
      <aside className="context-panel">{panel}</aside>
    </div>
  );
}
