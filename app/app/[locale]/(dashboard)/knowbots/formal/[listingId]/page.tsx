import { marketDetailPath } from '@/lib/auth/next-path'
import type { Metadata } from 'next'
import { getTranslations } from 'next-intl/server'

import { FormalMethodDetail } from '@/components/knowbots/formal-method-detail'
import { marketSession } from '@/lib/server/market-page'

export const dynamic = 'force-dynamic'
export const revalidate = 0

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('experts')
  return { title: t('title'), robots: { index: false, follow: false } }
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export default async function FormalMethodDetailPage({
  params,
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
  params: Promise<{ locale: string; listingId: string }>
}) {
  const { locale, listingId } = await params
  const validId = UUID.test(listingId) ? listingId : '00000000-0000-0000-0000-000000000000'
  const session = await marketSession(
    locale,
    marketDetailPath(`/${locale}/knowbots/formal/${validId}`, await searchParams),
  )

  return (
    <FormalMethodDetail
      listingId={validId}
      csrfToken={session.csrfToken}
      account={session.account}
    />
  )
}
