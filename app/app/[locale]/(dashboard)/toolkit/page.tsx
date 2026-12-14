import { ReferenceWorkspace } from '@/components/platform/reference-workspace'
import { serverEnv } from '@/env/server'
import { CommonReference } from '@/components/common/common-reference'
import { FeedbackProvider } from '@/components/common/common-kernel'
import { requireBrowserSession } from '@/lib/server/auth-session'

export const dynamic = 'force-dynamic'
export const revalidate = 0

export default async function CommonToolkitPage({
  params,
}: {
  params: Promise<{ locale: string }>
}) {
  const { locale } = await params
  const session = await requireBrowserSession(locale)
  return (
    <main className="mx-auto max-w-6xl space-y-6 p-8">
      <div>
        <h1 className="text-2xl font-semibold">Frontend Common Kernel</h1>
        <p className="text-muted-foreground mt-2">
          Neutral, adapter-driven capabilities shared with the Admin surface.
        </p>
      </div>
      <FeedbackProvider><CommonReference /></FeedbackProvider>
      {serverEnv.REFERENCE_UI_ENABLED ? (
        <ReferenceWorkspace
          runId="00000000-0000-5000-8000-000000000001"
          csrfToken={session.csrf_token}
        />
      ) : null}
    </main>
  )
}
