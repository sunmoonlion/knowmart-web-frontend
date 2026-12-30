'use client'

// 供需市场的取数（SDD 0018 第十一节）：经 knowmart 后端 /api/web/v1/knowmart/market
import { z } from 'zod'

import {
  formalDetailSchema,
  formalReturnSchema,
  type FormalMethodDetail,
} from '@/contracts/experts'
import {
  demandDetailSchema,
  demandSchema,
  documentSchema,
  expertListingSchema,
  expertMarketSchema,
  itemsOf,
  licenseSchema,
  listingSchema,
  materialSchema,
  messageSchema,
  myPublisherSchema,
  myShopSchema,
  pageOf,
  responseSchema,
  reviewSchema,
  rulesSchema,
  shopCardSchema,
  shopPositionSchema,
  shopPageSchema,
  tradeSchema,
} from '@/contracts/market'
import { ApiClientError, requestJson } from '@/lib/common/api-client'

const base = '/api/web/v1/knowmart/market'
const seg = encodeURIComponent

async function get<T extends z.ZodTypeAny>(schema: T, path: string): Promise<z.infer<T>> {
  return schema.parse(await requestJson(`${base}${path}`))
}

async function send<T extends z.ZodTypeAny>(
  schema: T,
  path: string,
  csrfToken: string,
  body?: unknown,
  method = 'POST',
): Promise<z.infer<T>> {
  return schema.parse(await requestJson(`${base}${path}`, { method, csrfToken, body }))
}

function query(params: Record<string, string | number | null | undefined>): string {
  const found = new URLSearchParams()
  for (const [key, value] of Object.entries(params)) {
    if (value !== null && value !== undefined && value !== '') found.set(key, String(value))
  }
  return found.size ? `?${found}` : ''
}

// ---------- 小店（SDD 0018 第十一节第 7 之二小节）----------
// 首页：有在架供给或公开需求的店；只按时间或店名排
export const fetchShops = (params: {
  q?: string
  category?: string | null
  sort?: 'time' | 'name'
  page?: number
}) => get(pageOf(shopCardSchema), `/shops${query(params)}`)
export const fetchShop = (id: string) => get(shopPageSchema, `/shops/${seg(id)}`)
export const fetchShopPosition = () => get(shopPositionSchema, '/shop/position')
export const fetchMyShop = () => get(myShopSchema, '/shop')
export const renameShop = (csrfToken: string, name: string) =>
  send(myShopSchema, '/shop', csrfToken, { name }, 'PUT')

// ---------- 驻场规则、举报 ----------
export const fetchRules = () => get(rulesSchema, '/rules')
export const report = (
  csrfToken: string,
  body: { target_kind: string; target_id: string; reason: string },
) => send(z.object({ report_id: z.string() }).loose(), '/reports', csrfToken, body)

// ---------- 发布主体与资质 ----------
export const fetchMyPublisher = () => get(myPublisherSchema, '/publisher')
export type PublisherForm = {
  kind: 'individual' | 'organization'
  name: string
  real_name?: string
  id_number?: string
  credit_code?: string
  legal_person?: string
  contact_name?: string
}
export const savePublisher = (csrfToken: string, body: PublisherForm) =>
  send(myPublisherSchema, '/publisher', csrfToken, body, 'PUT')

// 照片是请求体本身（不经 JSON）
export async function uploadDocument(file: File, kind: string, csrfToken: string) {
  const response = await fetch(`${base}/publisher/documents?kind=${seg(kind)}`, {
    method: 'POST',
    credentials: 'same-origin',
    cache: 'no-store',
    redirect: 'manual',
    body: file,
    headers: {
      Accept: 'application/json',
      'Content-Type': file.type || 'application/octet-stream',
      'X-CSRF-Token': csrfToken,
    },
  })
  const body = await response.json().catch(() => null)
  if (!response.ok) {
    throw new ApiClientError(response.status, {
      code: typeof body?.code === 'string' ? body.code : 'request_failed',
      message_key: 'errors.requestFailed',
      retryable: false,
      correlation_id: '',
    })
  }
  return z.object({ document: documentSchema }).loose().parse(body).document
}

export const addLicense = (
  csrfToken: string,
  body: {
    category: string
    license_name: string
    license_no: string
    valid_until: string | null
    document_id: string
  },
) => send(z.object({ license: licenseSchema }).loose(), '/publisher/licenses', csrfToken, body)

// ---------- 专家条目 ----------
export const fetchMyExperts = () =>
  get(
    itemsOf(
      expertListingSchema.extend({
        category: z.object({ code: z.string(), name: z.string() }).loose(),
        // 待处理的那几版：所绑数据失效，别人请不了（0043 第 4.3 节）
        held: z
          .array(
            z
              .object({ version: z.string(), reason: z.string(), at: z.string().nullable() })
              .loose(),
          )
          .default([]),
      }),
    ),
    '/experts/mine',
  )
export const setExpertListing = (
  csrfToken: string,
  knowbotId: string,
  body: { visibility: 'private' | 'public'; price: string | null; category?: string },
) =>
  send(
    z.object({ listing: expertListingSchema }).loose(),
    `/experts/${seg(knowbotId)}/listing`,
    csrfToken,
    body,
    'PUT',
  )
export const fetchExpertMarket = (knowbotId: string) =>
  get(expertMarketSchema, `/experts/${seg(knowbotId)}/market`)

// ---------- 知识条目 ----------
export type ListingForm = {
  title: string
  category: string
  description: string
  items: { item_id: string }[]
  sample: string
  rights_statement: string
  resale_allowed: boolean
  price: string | null
}
export const fetchKnowledge = (params: { q?: string; category?: string | null; page?: number }) =>
  get(pageOf(listingSchema), `/knowledge${query(params)}`)
export const fetchMyListings = () => get(itemsOf(listingSchema), '/knowledge/mine')
export const fetchMyMaterials = () => get(itemsOf(materialSchema), '/knowledge/materials')
export const fetchListing = async (id: string) =>
  (await get(z.object({ listing: listingSchema }).loose(), `/knowledge/${seg(id)}`)).listing
export const createListing = (csrfToken: string, body: ListingForm) =>
  send(z.object({ listing: listingSchema }).loose(), '/knowledge', csrfToken, body)
export const updateListing = (csrfToken: string, id: string, body: ListingForm) =>
  send(
    z.object({ listing: listingSchema }).loose(),
    `/knowledge/${seg(id)}`,
    csrfToken,
    body,
    'PUT',
  )
export const submitListing = (csrfToken: string, id: string) =>
  send(z.object({ listing: listingSchema }).loose(), `/knowledge/${seg(id)}/submit`, csrfToken)
export const delistListing = (csrfToken: string, id: string) =>
  send(z.object({ listing: listingSchema }).loose(), `/knowledge/${seg(id)}/delist`, csrfToken)
export const buyListing = (
  csrfToken: string,
  id: string,
  body: { request_id: string; demand_id?: string },
) => send(z.object({ trade: tradeSchema }).loose(), `/knowledge/${seg(id)}/buy`, csrfToken, body)

// ---------- 需求与响应 ----------
export type DemandForm = {
  kind: 'expert' | 'knowledge'
  title: string
  problem: string
  data_wanted: string
  deadline: string
  budget: string | null
  // 「公开到我的小店」：默认不勾；不勾照样匿名进需求大厅
  public_to_shop: boolean
}
export const fetchDemandHall = (params: { kind?: string | null; q?: string; page?: number }) =>
  get(pageOf(demandSchema), `/demands${query(params)}`)
export const fetchMyDemands = () => get(itemsOf(demandSchema), '/demands/mine')
export const fetchDemand = async (id: string) =>
  (await get(z.object({ demand: demandDetailSchema }).loose(), `/demands/${seg(id)}`)).demand
export const createDemand = (csrfToken: string, body: DemandForm) =>
  send(z.object({ demand: demandSchema }).loose(), '/demands', csrfToken, body)
export const closeDemand = (csrfToken: string, id: string) =>
  send(z.object({ demand: demandDetailSchema }).loose(), `/demands/${seg(id)}/close`, csrfToken)
export const respond = (
  csrfToken: string,
  demandId: string,
  body: {
    listing_kind: 'expert' | 'knowledge' | 'formal_expert' | 'formal_tool' | null
    listing_ref: string | null
    proposal: string
    price: string | null
    days: number | null
  },
) =>
  send(
    z.object({ response: responseSchema }).loose(),
    `/demands/${seg(demandId)}/responses`,
    csrfToken,
    body,
  )
export const chooseResponse = (csrfToken: string, demandId: string, responseId: string) =>
  send(
    z.object({ demand: demandDetailSchema }).loose(),
    `/demands/${seg(demandId)}/choose/${seg(responseId)}`,
    csrfToken,
  )
export const fetchMyResponses = () => get(itemsOf(responseSchema), '/responses/mine')
export const withdrawResponse = (csrfToken: string, id: string) =>
  send(z.object({ response: responseSchema }).loose(), `/responses/${seg(id)}/withdraw`, csrfToken)
// 被选中的卖家补附条目（Fable 评审 P2-9）
export const attachOffer = (
  csrfToken: string,
  id: string,
  body: {
    listing_kind: 'knowledge' | 'expert' | 'formal_expert' | 'formal_tool'
    listing_ref: string
  },
) =>
  send(
    z.object({ response: responseSchema }).loose(),
    `/responses/${seg(id)}/offer`,
    csrfToken,
    body,
  )

// ---------- 成交、评价 ----------
export const fetchTrades = (role: 'buyer' | 'seller', requestId?: string) =>
  get(itemsOf(tradeSchema), '/trades' + query({ role, request_id: requestId }))
export const reviewTrade = (
  csrfToken: string,
  tradeId: string,
  body: { rating: number; text: string },
) =>
  send(
    z.object({ review: reviewSchema }).loose(),
    `/trades/${seg(tradeId)}/review`,
    csrfToken,
    body,
  )
export const replyTrade = (csrfToken: string, tradeId: string, body: { reply: string }) =>
  send(z.object({ review: reviewSchema }).loose(), `/trades/${seg(tradeId)}/reply`, csrfToken, body)

// ---------- 留言 ----------
export const fetchMessages = (kind: 'demand' | 'response', id: string) =>
  get(itemsOf(messageSchema), `/messages/${kind}/${seg(id)}`)
export const postMessage = (
  csrfToken: string,
  kind: 'demand' | 'response',
  id: string,
  body: string,
) =>
  send(z.object({ message: messageSchema }).loose(), `/messages/${kind}/${seg(id)}`, csrfToken, {
    body,
  })

export const problemCode = (error: unknown): string =>
  error instanceof ApiClientError ? error.problem.code : 'failed'

const incubationScope = z.enum(['none', 'acquired', 'platform'])
export type IncubationScope = z.infer<typeof incubationScope>
const pin = z.object({
  method_id: z.uuid(),
  version: z.number().int().positive(),
  digest: z.string().regex(/^sha256:[a-f0-9]{64}$/),
})
export const fetchOwnFormalListings = (after: string | null) =>
  get(
    z
      .object({
        regulated_categories: z
          .array(
            z
              .object({
                code: z.string(),
                group_name: z.string(),
                name: z.string(),
                license: z.boolean().optional(),
              })
              .loose(),
          )
          .optional(),
        directory_categories: z
          .record(
            z.enum(['tool', 'expert']),
            z.array(z.object({ code: z.string(), group_name: z.string(), name: z.string() })),
          )
          .optional(),
        items: z.array(
          z
            .object({
              listing_id: z.uuid(),
              reference: pin,
              title: z.string(),
              purpose: z.string().optional(),
              method_kind: z.enum(['tool', 'expert']).nullish(),
              category: z.string().optional(),
              editable_category: z.string().nullish(),
              suggested_category: z.string().nullish(),
              price: z.string().nullish(),
              incubation_scope: incubationScope.optional(),
              review_note: z.string().nullish(),
              delist_reason: z.string().nullish(),
              scope: z.enum(['self', 'public']),
              status: z.enum(['listed', 'pending', 'withdrawn', 'rejected', 'taken_down']),
            })
            .loose(),
        ),
        next: z.uuid().nullable(),
      })
      .loose(),
    '/formal-methods/listings' + query({ after }),
  )
export const submitFormalListing = (
  csrfToken: string,
  body: {
    reference: z.infer<typeof pin>
    category: string
    directory_category?: string | null
    price?: string | null
  },
) =>
  send(
    z.object({ listing_id: z.uuid(), status: z.string() }).loose(),
    '/formal-methods/listings',
    csrfToken,
    body,
  )
export const acquireFormalListing = (csrfToken: string, id: string, demandId?: string) =>
  send(
    z.object({ listing_id: z.uuid(), status: z.literal('acquired') }).loose(),
    `/formal-methods/listings/${seg(id)}/acquisitions` + query({ demand_id: demandId }),
    csrfToken,
  )
export const fetchFormalListingDetail = async (id: string): Promise<FormalMethodDetail> =>
  (await get(formalDetailSchema, `/formal-methods/listings/${seg(id)}`)).listing
export const formalSummonReturnUrl = async (
  csrfToken: string,
  id: string,
  origin: { app: string; ref: string | null },
  variantListingId?: string | null,
): Promise<string> => {
  const payload: Record<string, string> = { from: origin.app }
  if (origin.ref !== null) payload.ref = origin.ref
  if (variantListingId) payload.variant_listing_id = variantListingId
  return (
    await send(
      formalReturnSchema,
      `/formal-methods/listings/${seg(id)}/summon-return`,
      csrfToken,
      payload,
    )
  ).return_url
}
export const classifyMethod = (csrfToken: string, id: string, code: string) =>
  send(
    z.object({ code: z.string() }),
    `/formal-methods/listings/${seg(id)}/directory-category`,
    csrfToken,
    { code },
    'PUT',
  )
export const withdrawFormalListing = (csrfToken: string, id: string) =>
  send(
    z.object({ listing_id: z.uuid(), status: z.literal('withdrawn') }),
    `/formal-methods/listings/${seg(id)}`,
    csrfToken,
    undefined,
    'DELETE',
  )
export const setIncubationPermission = (csrfToken: string, id: string, scope: IncubationScope) =>
  send(
    z.object({ listing_id: z.uuid(), reference: pin, scope: incubationScope }),
    `/formal-methods/listings/${seg(id)}/incubation-permission`,
    csrfToken,
    { scope },
    'PUT',
  )

const publicCard = z.object({
  material_id: z.uuid(),
  version_no: z.number().int().positive(),
  revision: z.number().int().nonnegative(),
  name: z.string(),
  channel: z.string(),
  saved: z.boolean(),
})
export type PublicCard = z.infer<typeof publicCard>
const favoriteReceipt = publicCard
  .pick({ material_id: true, version_no: true, revision: true })
  .extend({
    operation: z.uuid(),
    saved: z.literal(true),
    contract_version: z.literal(1),
  })
export type FavoriteReceipt = z.infer<typeof favoriteReceipt>
export const publicOriginals = (page: number, q: string) =>
  get(
    z.object({ contract_version: z.literal(1), items: z.array(publicCard), more: z.boolean() }),
    '/originals' + query({ page, q }),
  )
export const favoriteResult = (operation: string) =>
  get(favoriteReceipt, '/favorites/' + seg(operation))
export const saveOriginal = (
  csrfToken: string,
  operation: string,
  { material_id, version_no, revision }: PublicCard,
) =>
  send(favoriteReceipt, '/favorites', csrfToken, { operation, material_id, version_no, revision })
