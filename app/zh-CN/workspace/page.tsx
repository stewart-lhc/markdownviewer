import {
  buildWorkspaceMetadata,
  type WorkspacePageContentProps,
  WorkspacePageContent
} from "@/components/workspace/workspace-page-content";

type WorkspacePageProps = Omit<WorkspacePageContentProps, "locale">;

export async function generateMetadata({ searchParams }: WorkspacePageProps) {
  return buildWorkspaceMetadata("zh-CN", await searchParams);
}

export default function ChineseWorkspacePage(props: WorkspacePageProps) {
  return WorkspacePageContent({ ...props, locale: "zh-CN" });
}
