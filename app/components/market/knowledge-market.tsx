'use client'

import { useMutation, useQuery } from '@tanstack/react-query'
import { useLocale, useTranslations } from 'next-intl'
import Link from 'next/link'
import { useState } from 'react'

import { Button } from '@/components/ui/button'
import { MARKET_CATEGORIES } from '@/lib/market/categories'
import { buyListing, fetchKnowledge, fetchListing, fetchTrades } from '@/lib/market/client'

import { canShowReceipt, KnowledgeDelivery } from './knowledge-delivery'
import { PublicOriginals } from './public-originals'
import { MarketShell } from './market-shell'
import {
  Badge,
  inputClass,
  Pager,
  Price,
  Problem,
  ReportButton,
  Reviews,
  ShopLink,
  Stars,
} from './parts'

type Props = { csrfToken: string; account: React.ReactNode }

// 市场里的知识（SDD 0018 第十一节）：上架的知识条目，按类目、关键词找
export function KnowledgeMarket({ account, csrfToken, initial }: Props & { initial?: string }) {
  const t = useTranslations('marketUi')
  const locale = useLocale()
  const [words, setWords] = useState('')
  const [filters, setFilters] = useState<{ q: string; category: string | null; page: number }>({
    q: '',
    category: null,
    page: 1,
  })
  const list = useQuery({
    queryKey: ['market', 'knowledge', filters] as const,
    queryFn: () => fetchKnowledge(filters),
  })
  return (
    <MarketShell account={account}>
      <div className="mx-auto w-full max-w-5xl space-y-6 px-6 py-8">
        <header>
          <h1 className="text-2xl font-semibold tracking-tight">{t('knowledge.title')}</h1>
          <p className="text-muted-foreground mt-1 text-sm">{t('knowledge.lead')}</p>
        </header>
        <PublicOriginals csrfToken={csrfToken} initial={initial} />
        <form
          role="search"
          className="flex flex-wrap gap-2"
          onSubmit={(event) => {
            event.preventDefault()
            setFilters({ ...filters, q: words, page: 1 })
          }}
        >
          <input
            type="search"
            className={`${inputClass} max-w-sm`}
            aria-label={t('search')}
            placeholder={t('search')}
            value={words}
            maxLength={100}
            onChange={(event) => setWords(event.target.value)}
          />
          <select
            className={`${inputClass} w-auto`}
            aria-label={t('category')}
            value={filters.category ?? ''}
            onChange={(event) =>
              setFilters({ ...filters, category: event.target.value || null, page: 1 })
            }
          >
            <option value="">{t('allCategories')}</option>
            {MARKET_CATEGORIES.map((c) => (
              <option key={c.code} value={c.code}>
                {c.group} · {c.name}
              </option>
            ))}
          </select>
          <Button type="submit" size="sm">
            {t('find')}
          </Button>
        </form>
        {list.isPending ? (
          <p className="text-muted-foreground text-sm">{t('loading')}</p>
        ) : list.isError ? (
          <Problem error={list.error} />
        ) : list.data.items.length === 0 ? (
          <p className="text-muted-foreground rounded-xl border border-dashed px-4 py-8 text-center text-sm">
            {t('knowledge.empty')}
          </p>
        ) : (
          <ul className="grid gap-3 sm:grid-cols-2" aria-label={t('knowledge.title')}>
            {list.data.items.map((item) => (
              <li key={item.listing_id} className="rounded-xl border p-4">
                <Link
                  href={`/${locale}/knowledge/${item.listing_id}`}
                  className="font-medium hover:underline"
                >
                  {item.title}
                </Link>
                <p className="text-muted-foreground mt-1 line-clamp-2 text-sm">
                  {item.description}
                </p>
                <p className="mt-2 flex flex-wrap items-center gap-2 text-sm">
                  <Badge>{item.category.name}</Badge>
                  <Price value={item.price} />
                  <span className="text-muted-foreground text-xs">
                    {t('files', { count: item.items.length })}
                  </span>
                </p>
              </li>
            ))}
          </ul>
        )}
        {list.data ? (
          <Pager
            page={list.data.page}
            total={list.data.total}
            size={list.data.page_size}
            onPage={(page) => setFilters({ ...filters, page })}
          />
        ) : null}
      </div>
    </MarketShell>
  )
}

// 一条知识：内容说明、几份、样张、权利声明、发布主体、评价；买下后 knowbase 给你建使用权，
// 进你总栏的「买来的」（user-data/v2，不复制、不分应用）
export function KnowledgeDetail({
  csrfToken,
  account,
  listingId,
  demandId,
}: Props & { listingId: string; demandId: string | null }) {
  const t = useTranslations('marketUi')
  const listing = useQuery({
    queryKey: ['market', 'listing', listingId] as const,
    queryFn: () => fetchListing(listingId),
  })
  // 本次购买只发一次。未收到回执时凭原号查交付。
  const [requestId] = useState(() => crypto.randomUUID())
  const buy = useMutation({
    retry: false,
    mutationFn: () =>
      buyListing(csrfToken, listingId, {
        request_id: requestId,
        ...(demandId ? { demand_id: demandId } : {}),
      }),
  })
  const lookup = useQuery({
    queryKey: ['market', 'purchase', requestId],
    enabled: false,
    gcTime: 0,
    retry: false,
    queryFn: async () => {
      const { items } = await fetchTrades('buyer', requestId)
      const [trade] = items
      return items.length === 1 &&
        trade?.kind === 'knowledge' &&
        trade.listing_ref === listingId &&
        trade.role === 'buyer' &&
        trade.demand_id === demandId
        ? trade
        : null
    },
  })
  const receipt = canShowReceipt(lookup.error) ? lookup.data : null
  const item = listing.data
  return (
    <MarketShell account={account}>
      <div className="mx-auto w-full max-w-3xl space-y-6 px-6 py-8">
        {buy.isError ? (
          <section className="space-y-3 rounded-xl border p-4 text-sm [overflow-wrap:anywhere]">
            <p>{t('knowledge.requestNumber', { id: requestId })}</p>
            {receipt ? (
              <>
                {receipt.status === 'failed' ? <p>{t('knowledge.failedOrder')}</p> : null}
                <KnowledgeDelivery trade={receipt} stale={lookup.isError} />
              </>
            ) : (
              <>
                <p role="status">{t('knowledge.checkOrder')}</p>
                <Problem error={lookup.error ?? (lookup.isPending ? buy.error : null)} />
              </>
            )}
            <Button disabled={lookup.isFetching} onClick={() => void lookup.refetch()}>
              {t('knowledge.lookup')}
            </Button>
          </section>
        ) : listing.isPending ? (
          <p className="text-muted-foreground text-sm">{t('loading')}</p>
        ) : listing.isError || !item ? (
          <Problem error={listing.error} />
        ) : (
          <>
            <header className="space-y-2">
              <h1 className="text-2xl font-semibold tracking-tight">{item.title}</h1>
              <p className="flex flex-wrap items-center gap-2 text-sm">
                <Badge>{item.category.name}</Badge>
                <Price value={item.price} />
                <Stars rating={item.rating} />
                {item.publisher ? (
                  <span className="text-muted-foreground text-xs">
                    {t('publishedBy', { name: item.publisher.name })}
                    {item.publisher.real_name_verified ? ` · ${t('verified')}` : ''}
                  </span>
                ) : null}
                <ShopLink shop={item.shop} />
              </p>
            </header>
            <section className="space-y-2 text-sm">
              <h2 className="font-semibold">{t('knowledge.description')}</h2>
              <p className="whitespace-pre-wrap">{item.description}</p>
              <ul className="text-muted-foreground list-disc pl-5">
                {item.items.map((file, index) => (
                  <li key={index}>{file.name}</li>
                ))}
              </ul>
            </section>
            {item.sample ? (
              <section className="space-y-2 text-sm">
                <h2 className="font-semibold">{t('knowledge.sample')}</h2>
                <pre className="bg-muted overflow-x-auto rounded-lg p-3 text-xs whitespace-pre-wrap">
                  {item.sample}
                </pre>
              </section>
            ) : null}
            <section className="space-y-1 text-sm">
              <h2 className="font-semibold">{t('knowledge.rights')}</h2>
              <p className="whitespace-pre-wrap">{item.rights_statement}</p>
              <p className="text-muted-foreground text-xs">
                {item.resale_allowed
                  ? t('knowledge.resaleAllowed')
                  : t('knowledge.resaleNotAllowed')}
              </p>
            </section>
            {item.mine ? (
              <p className="text-muted-foreground text-sm">{t('knowledge.yours')}</p>
            ) : buy.isSuccess ? (
              <p role="status" className="rounded-lg border px-3 py-2 text-sm">
                {buy.data.trade.status === 'failed'
                  ? t(
                      buy.data.trade.failure === 'item_not_for_sale'
                        ? 'knowledge.boughtNotForSale'
                        : 'knowledge.boughtFailed',
                    )
                  : t('knowledge.bought')}
              </p>
            ) : (
              <section className="space-y-3 rounded-xl border p-4 text-sm">
                <h2 className="font-semibold">{t('knowledge.buy')}</h2>
                <p className="text-muted-foreground text-xs">{t('knowledge.where')}</p>
                <p className="text-muted-foreground text-xs">{t('knowledge.noPayment')}</p>
                <Button disabled={buy.isPending} onClick={() => buy.mutate()}>
                  {buy.isPending ? t('working') : t('knowledge.buyNow')}
                </Button>
              </section>
            )}
            <section className="space-y-2">
              <h2 className="text-sm font-semibold">{t('reviews')}</h2>
              <Reviews reviews={item.reviews ?? []} />
            </section>
            {!item.mine ? (
              <ReportButton csrfToken={csrfToken} kind="knowledge" targetId={item.listing_id} />
            ) : null}
          </>
        )}
      </div>
    </MarketShell>
  )
}
