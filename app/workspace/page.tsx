import {
  buildWorkspaceMetadata,
  type WorkspacePageContentProps,
  WorkspacePageContent
} from "@/components/workspace/workspace-page-content";
import { defaultLocale } from "@/lib/i18n/locales";

type WorkspacePageProps = Omit<WorkspacePageContentProps, "locale">;

export async function generateMetadata({ searchParams }: WorkspacePageProps) {
  return buildWorkspaceMetadata(defaultLocale, await searchParams);
}

export default function WorkspacePage(props: WorkspacePageProps) {
  return WorkspacePageContent({ ...props, locale: defaultLocale });
}
