import { caseStatusLabelKey, caseStatusTone } from '../../features/cases/case-progress';
import { t } from '../../lib/i18n/i18n';
import { Badge } from './Badge';

/** Localised, tone-coded case status. Tolerates unknown / missing statuses. */
export function StatusBadge({ status, compact }: { status: unknown; compact?: boolean }) {
  return <Badge label={t(caseStatusLabelKey(status))} variant={caseStatusTone(status)} compact={compact} />;
}
