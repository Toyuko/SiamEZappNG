import type { CaseStatus } from '../../features/cases/cases.types';
import { t } from '../../lib/i18n/i18n';
import { Badge } from './Badge';

const statusVariantMap: Record<CaseStatus, 'info' | 'pending' | 'error' | 'success'> = {
  NEW: 'info',
  IN_PROGRESS: 'info',
  WAITING_CLIENT: 'pending',
  COMPLETED: 'success',
};

export function StatusBadge({ status }: { status: CaseStatus | string }) {
  const known = status in statusVariantMap;
  const variant = known ? statusVariantMap[status as CaseStatus] : 'info';
  const label = known ? t(`cases.statusLabel.${status}`) : String(status).replaceAll('_', ' ');
  return <Badge label={label} variant={variant} />;
}
