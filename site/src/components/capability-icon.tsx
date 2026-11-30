import {
  ArrowUpDown,
  AudioLines,
  Binary,
  Box,
  GitBranch,
  Image,
  MessageSquareText,
  Sparkles,
  Video,
  type LucideIcon,
} from 'lucide-react';

const CAPABILITY_ICONS: Record<string, LucideIcon> = {
  text: MessageSquareText,
  image: Image,
  audio: AudioLines,
  video: Video,
  embedding: Binary,
  rerank: ArrowUpDown,
  decision: GitBranch,
  '3d': Box,
};

export function CapabilityIcon({ capability, className }: { capability: string; className?: string }) {
  const Icon = CAPABILITY_ICONS[capability] ?? Sparkles;
  return <Icon className={className} aria-hidden="true" />;
}
