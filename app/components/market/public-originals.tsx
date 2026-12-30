'use client'

import { useQuery } from '@tanstack/react-query'
import { useTranslations } from 'next-intl'
import { useRef, useState } from 'react'
import { Button } from '@/components/ui/button'
import { ApiClientError } from '@/lib/common/api-client'
import {
  favoriteResult,
  publicOriginals,
  saveOriginal,
  type PublicCard,
  type FavoriteReceipt,
} from '@/lib/market/client'
import { inputClass } from './parts'

export function PublicOriginals({ csrfToken, initial }: { csrfToken: string; initial?: string }) {
  const t = useTranslations('marketUi.originals')
  const [open, setOpen] = useState(!!initial)
  const [q, setQ] = useState('')
  const [page, setPage] = useState(1)
  const [pending, setPending] = useState(initial)
  const [receipt, setReceipt] = useState<FavoriteReceipt | null>(null)
  const [rejected, setRejected] = useState(false)
  const writing = useRef(false)
  const [busy, setBusy] = useState(false)
  const list = useQuery({
    queryKey: ['market', 'originals', q, page],
    queryFn: () => publicOriginals(page, q),
    enabled: open,
    gcTime: 0,
    retry: false,
    refetchOnWindowFocus: 'always',
  })
  function remember(operation?: string) {
    const here = new URL(window.location.href)
    if (operation) here.searchParams.set('favorite', operation)
    else here.searchParams.delete('favorite')
    window.history.replaceState(window.history.state, '', here)
    setPending(operation)
  }
  async function decide(card?: PublicCard) {
    if (writing.current || (card && pending)) return
    const operation = card ? crypto.randomUUID() : pending
    if (!operation) return
    writing.current = true
    setBusy(true)
    setRejected(false)
    if (card) {
      setReceipt(null)
      remember(operation)
    }
    try {
      const result = card
        ? await saveOriginal(csrfToken, operation, card)
        : await favoriteResult(operation)
      if (
        result.operation !== operation ||
        !result.saved ||
        (card &&
          (result.material_id !== card.material_id ||
            result.version_no !== card.version_no ||
            result.revision !== card.revision + 1))
      )
        return
      setReceipt(result)
      remember()
      void list.refetch()
    } catch (error) {
      if (
        card &&
        error instanceof ApiClientError &&
        [400, 401, 403, 404, 409, 422].includes(error.status)
      ) {
        setRejected(true)
        remember()
        void list.refetch()
      }
    } finally {
      writing.current = false
      setBusy(false)
    }
  }
  return (
    <section className="space-y-3 rounded-xl border p-4 text-sm" aria-label={t('title')}>
      <Button variant="outline" aria-expanded={open} onClick={() => setOpen(!open)}>
        {t('title')}
      </Button>
      {open && (
        <>
          <p className="text-muted-foreground">{t('lead')}</p>
          <form
            className="flex flex-wrap gap-2"
            onSubmit={(event) => {
              event.preventDefault()
              setQ(String(new FormData(event.currentTarget).get('q') ?? '').trim())
              setPage(1)
            }}
          >
            <input
              className={inputClass + ' max-w-sm min-w-0'}
              name="q"
              type="search"
              placeholder={t('find')}
              aria-label={t('find')}
              maxLength={100}
            />
            <Button type="submit">{t('find')}</Button>
          </form>
          {receipt && (
            <p role="status" className="break-all">
              {t('success', { version: receipt.version_no, id: receipt.operation })}
            </p>
          )}
          {rejected && <p role="alert">{t('rejected')}</p>}
          {pending && !busy && (
            <div role="alert" className="space-y-2 break-all">
              <p>{t('unknown', { id: pending })}</p>
              <Button onClick={() => void decide()}>{t('check')}</Button>
            </div>
          )}
          {list.isFetching ? (
            <p>{t('loading')}</p>
          ) : list.isError ? (
            <div role="alert">
              {t('failed')}{' '}
              <Button variant="outline" onClick={() => void list.refetch()}>
                {t('refresh')}
              </Button>
            </div>
          ) : (
            <>
              <ul className="divide-y">
                {list.data?.items.map((card) => (
                  <li
                    key={card.material_id}
                    className="flex flex-wrap items-center justify-between gap-2 py-3"
                  >
                    <div className="min-w-0 break-all">
                      <p className="font-medium">{card.name}</p>
                      <p className="text-muted-foreground">
                        {t('version', { source: card.channel, version: card.version_no })}
                      </p>
                    </div>
                    {card.saved ? (
                      <span>{t('saved')}</span>
                    ) : (
                      <Button disabled={!!pending || busy} onClick={() => void decide(card)}>
                        {t('add')}
                      </Button>
                    )}
                  </li>
                ))}
              </ul>
              {!list.data?.items.length && <p>{t('empty')}</p>}
              <div className="flex gap-2">
                {page > 1 && (
                  <Button variant="outline" onClick={() => setPage(page - 1)}>
                    {t('prev')}
                  </Button>
                )}
                {list.data?.more && (
                  <Button variant="outline" onClick={() => setPage(page + 1)}>
                    {t('next')}
                  </Button>
                )}
                <Button variant="ghost" onClick={() => void list.refetch()}>
                  {t('refresh')}
                </Button>
              </div>
            </>
          )}
        </>
      )}
    </section>
  )
}
