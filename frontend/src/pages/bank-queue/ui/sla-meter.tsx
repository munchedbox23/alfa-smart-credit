import { REVIEW_SLA_MINUTES } from "@entities/staff-application";
import { formatDuration } from "@shared/lib";

import { Meter, MeterFill, Primary, Secondary, Stack } from "./styles";

interface IProps {
  since: string;
  now: number;
  showSla: boolean;
  breached: boolean;
}

export function SlaMeter(props: IProps) {
  const { since, now, showSla, breached } = props;
  const minutes = Math.max(0, (now - new Date(since).getTime()) / 60_000);

  return (
    <Stack>
      <Primary style={breached ? { color: "var(--bank-red)" } : undefined}>
        {formatDuration(minutes)}
      </Primary>
      {showSla && (
        <>
          <Meter
            role="img"
            aria-label={`Использовано ${Math.round((minutes / REVIEW_SLA_MINUTES) * 100)}% срока рассмотрения`}
          >
            <MeterFill $ratio={minutes / REVIEW_SLA_MINUTES} />
          </Meter>
          <Secondary>{breached ? "срок рассмотрения вышел" : "до срока рассмотрения"}</Secondary>
        </>
      )}
    </Stack>
  );
}
