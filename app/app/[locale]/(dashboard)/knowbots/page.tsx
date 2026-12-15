import type { Metadata } from 'next'
import { getTranslations } from 'next-intl/server'

import { ExpertCatalog } from '@/components/knowbots/expert-catalog'
import { marketSession } from '@/lib/server/market-page'

export const dynamic = 'force-dynamic'
export const revalidate = 0

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('market.nav')
  return { title: t('market'), robots: { index: false, follow: false } }
}

// 专家目录（SDD 0032）。路径沿用 /knowbots：工作台「请我的分身」与登录回跳都认它
export default async function ExpertsPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const { locale } = await params
  // 登录完回到这里，从工作台带来的 from、ref 不丢
  const query = new URLSearchParams()
  for (const [key, value] of Object.entries(await searchParams)) {
    if (
      ['from', 'ref', 'kind', 'category', 'q', 'sort', 'updated', 'page'].includes(key) &&
      typeof value === 'string'
    )
      query.set(key, value)
  }
  const next = `/${locale}/knowbots${query.size ? `?${query.toString()}` : ''}`
  const session = await marketSession(locale, next)

  return (
    <ExpertCatalog
      csrfToken={session.csrfToken}
      account={session.account}
    />
  )
}
