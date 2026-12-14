import { redirect } from 'next/navigation'

// 旧书签沿用普通登录入口，已有会话直接回小店列表。
export default async function FormerDashboard({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params
  redirect(`/${locale}/login`)
}
