'use client'

import { requestJson } from '@/lib/common/api-client'

export class KnowbotContractError extends Error {
  constructor(options?: { cause?: unknown }) {
    super('knowbot_contract_invalid')
    this.name = 'KnowbotContractError'
    if (options?.cause !== undefined) this.cause = options.cause
  }
}

const base = '/api/web/v1/knowbots'

export async function stopKnowbotVersion(
  knowbotId: string,
  version: string,
  csrfToken: string,
): Promise<void> {
  const path = `${base}/${encodeURIComponent(knowbotId)}/versions/${encodeURIComponent(version)}/stop`
  await requestJson(path, { method: 'POST', csrfToken })
}
