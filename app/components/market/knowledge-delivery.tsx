import { useTranslations } from 'next-intl'

import { CrossAppLink } from '@/components/common/cross-app-link'
import type { Trade } from '@/contracts/market'
import { ApiClientError } from '@/lib/common/api-client'

export function canShowReceipt(error: unknown) {
  return (
    !(error instanceof ApiClientError) ||
    error.status >= 500 ||
    error.status === 408 ||
    error.status === 429
  )
}

export function KnowledgeDelivery({ trade, stale = false }: { trade: Trade; stale?: boolean }) {
  const t = useTranslations('marketUi.bought')
  return (
    <div className="space-y-1 text-xs [overflow-wrap:anywhere]">
      <p>{t('number', { id: trade.trade_id })}</p>
      {stale ? <p role="status">{t('stale')}</p> : null}
      {trade.status === 'granting' ? <p>{t('processing')}</p> : null}
      {trade.status === 'done' && !trade.granted.length ? <p>{t('pending')}</p> : null}
      <ul className="space-y-1">
        {trade.granted.map((item, i) => {
          const name = item.name ?? t('unnamed')
          const version = item.version_no
          return (
            <li key={i}>
              {!stale &&
              trade.role &&
              item.access === 'available' &&
              item.item_id &&
              version &&
              item.holding_id ? (
                <CrossAppLink
                  to="knowbase.library"
                  values={{
                    category: trade.role === 'buyer' ? 'purchased' : 'uploaded',
                    material: item.item_id,
                    version_no: String(version),
                    holding_id: item.holding_id,
                  }}
                  fallback={
                    <span>
                      {name} · {t('notConfigured')}
                    </span>
                  }
                  className="text-primary hover:underline"
                >
                  {name}
                </CrossAppLink>
              ) : (
                <span>
                  {name} · {t(item.access === 'unavailable' ? 'unavailable' : 'pending')}
                </span>
              )}
              {version ? (
                <span className="text-muted-foreground"> · {t('version', { version })}</span>
              ) : null}
            </li>
          )
        })}
        {trade.pending_files?.map((name, i) => (
          <li key={'pending' + i}>
            {name ?? t('unnamed')} · {t('waiting')}
          </li>
        ))}
      </ul>
    </div>
  )
}
