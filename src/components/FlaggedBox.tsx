import { InfoBox } from "@/components/InfoBox";
import type { FlaggedContent } from "@/types/moderation";
import { formatDate, formatTime } from "@/utils/chatTime";
import { categoryText, SOURCES } from "@/utils/moderation";

/** AI 검사에 걸린 글 하나 */
export function FlaggedBox({ flagged }: { flagged: FlaggedContent }) {
  const time = formatTime(flagged.flaggedAt);
  const day = formatDate(flagged.flaggedAt) === time ? "" : "오늘 ";
  return (
    <InfoBox
      title={`${categoryText([flagged])} · ${SOURCES[flagged.source]} · ${day}${time}`}
      body={`“${flagged.content}”`}
    />
  );
}
