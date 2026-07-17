import {
  buildMarkdownCompatibilityLabMetadata,
  MarkdownCompatibilityLab
} from "@/components/compatibility/markdown-compatibility-lab";

export const metadata = buildMarkdownCompatibilityLabMetadata();

export default function MarkdownRenderingCompatibilityPage() {
  return <MarkdownCompatibilityLab />;
}

