import type { Metadata } from 'next'
import { getTranslations } from 'next-intl/server'

import { KnowledgeMarket } from '@/components/market/knowledge-market'
import { marketSession } from '@/lib/server/market-page'

export const dynamic = 'force-dynamic'
export const revalidate = 0

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('marketUi')
  return { title: t('knowledge.title'), robots: { index: false, follow: false } }
}

// 供需市场（SDD 0018 第十一节）
export default async function Page({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>
  searchParams: Promise<{ favorite?: string | string[] }>
}) {
  const { locale } = await params
  const value = (await searchParams).favorite
  const initial =
    typeof value === 'string' && /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(value)
      ? value
      : undefined
  const { account, csrfToken } = await marketSession(
    locale,
    `/${locale}/knowledge` + (initial ? '?favorite=' + initial : ''),
  )
  return <KnowledgeMarket account={account} csrfToken={csrfToken} initial={initial} />
}
