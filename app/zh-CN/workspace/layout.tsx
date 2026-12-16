import type { ReactNode } from "react";
import "../../workspace.css";

type WorkspaceLayoutProps = {
  children: ReactNode;
};

export default function WorkspaceLayout({ children }: WorkspaceLayoutProps) {
  return children;
}
