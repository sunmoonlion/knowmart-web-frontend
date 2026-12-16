import { z } from 'zod'
import { isPlainWebAddress } from '@/contracts/cross-app'

// 专家目录的约定（后端 app/interfaces/endpoints/expert_routes.py，SDD 0032）。
// 谁看得到哪个专家只由后端判；这里只核形状。

const categorySchema = z
  .object({
    code: z.string().min(1).max(64),
    name: z.string().min(1).max(64),
    group: z.string().min(1).max(32),
    group_name: z.string().min(1).max(32),
  })
  .strict()

const itemSchema = z
  .object({
    knowbot_id: z.string().uuid(),
    name: z.string().min(1).max(80),
    tagline: z.string().max(200),
    category: categorySchema,
    version: z.string().regex(/^[1-9][0-9]{0,5}$/),
    updated_at: z.string().min(1),
    owned: z.boolean(),
  })
  .strict()

const treeSchema = z.array(
  z
    .object({
      group: z.string().min(1).max(32),
      group_name: z.string().min(1).max(32),
      count: z.number().int().nonnegative(),
      children: z.array(
        z
          .object({
            code: z.string().min(1).max(64),
            name: z.string().min(1).max(64),
            count: z.number().int().nonnegative(),
          })
          .strict(),
      ),
    })
    .strict(),
)

export const expertListSchema = z
  .object({
    contract_version: z.literal(1),
    items: z.array(itemSchema),
    total: z.number().int().nonnegative(),
    page: z.number().int().positive(),
    page_size: z.number().int().positive(),
    categories: treeSchema,
  })
  .strict()

const publicSlotSummarySchema = z
  .object({
    name: z.string(),
    description: z.string(),
    required: z.boolean(),
    schema_type: z.string(),
    domain_id: z.string().nullish(),
    domain_label: z.string().nullish(),
  })
  .loose()

const publicAccessSummarySchema = z
  .object({
    capability_ref: z.string(),
    operations: z.array(z.string()),
    required_when: z.enum(['always', 'when_selected']).optional(),
    approval_scope: z.enum(['envelope', 'per_action']).optional(),
  })
  .loose()

const publicIntakeModeSchema = z
  .object({
    listing_id: z.uuid().nullish(),
    reference: z.object({
      method_id: z.uuid(),
      version: z.number().int().positive(),
      digest: z.string().regex(/^sha256:[a-f0-9]{64}$/),
    }),
    variant_kind: z.enum(['direct', 'supply']),
    label: z.string(),
    applies_when: z.array(z.string()).default([]),
    public_inputs: z.array(publicSlotSummarySchema).default([]),
    access_summary: z.array(publicAccessSummarySchema).default([]),
    per_action_approval_count: z.number().int().nonnegative().default(0),
  })
  .loose()

export type PublicIntakeMode = z.infer<typeof publicIntakeModeSchema>

export const formalReturnSchema = z
  .object({
    contract_version: z.literal(1),
    return_url: z
      .string()
      .max(2048)
      .refine((value) => {
        if (!isPlainWebAddress(value)) return false
        const params = new URL(value).searchParams
        if (
          params.getAll('mode').length !== 1 ||
          params.get('mode') !== 'expert' ||
          params.size !== 2
        )
          return false
        const pins = params.getAll('formal_method')
        if (pins.length !== 1) return false
        try {
          return catalogMethod.shape.reference.strict().safeParse(JSON.parse(pins[0])).success
        } catch {
          return false
        }
      }),
  })
  .strict()

const catalogMethod = z
  .object({
    listing_id: z.uuid(),
    reference: z.object({
      method_id: z.uuid(),
      version: z.number().int().positive(),
      digest: z.string().regex(/^sha256:[a-f0-9]{64}$/),
    }),
    method_kind: z.enum(['tool', 'expert']),
    name: z.string(),
    tagline: z.string(),
    category: categorySchema,
    updated_at: z.string(),
    scope: z.enum(['self', 'public']).optional(),
    owned: z.boolean().optional(),
    acquired: z.boolean().optional(),
    summonable: z.boolean(),
    price: z.string().nullable().optional(),
    shop: z.object({ shop_id: z.string(), name: z.string() }).nullable().optional(),
    public_contract: z
      .object({
        public_inputs: z.array(publicSlotSummarySchema).default([]),
        what_to_return: z.array(publicSlotSummarySchema).default([]),
        v0_check_kinds: z.array(z.string()).default([]),
        has_blind_review: z.boolean().default(false),
        per_action_approval_count: z.number().int().nonnegative().default(0),
        intake_modes: z.array(publicIntakeModeSchema).default([]),
      })
      .loose()
      .optional(),
  })
  .loose()

export type CatalogFormalMethod = z.infer<typeof catalogMethod>

export const formalDetailSchema = z
  .object({
    contract_version: z.literal(1),
    listing: z
      .object({
        listing_id: z.uuid(),
        reference: z.object({
          method_id: z.uuid(),
          version: z.number().int().positive(),
          digest: z.string().regex(/^sha256:[a-f0-9]{64}$/),
        }),
        method_kind: z.enum(['tool', 'expert']),
        title: z.string(),
        purpose: z.string(),
        scope: z.enum(['self', 'public']),
        status: z.enum(['pending', 'listed', 'withdrawn', 'rejected', 'taken_down']),
        owned: z.boolean(),
        acquired: z.boolean(),
        summonable: z.boolean(),
        category: categorySchema,
        regulated_category: categorySchema,
        price: z.string().nullable(),
        incubation_scope: z.enum(['none', 'acquired', 'platform']),
        updated_at: z.string(),
        public_contract: z
          .object({
            method_kind: z.enum(['tool', 'expert']),
            title: z.string(),
            purpose: z.string(),
            applies_when: z.array(z.string()),
            excludes: z.array(z.string()),
            promises: z.record(z.string(), z.string()),
            public_inputs: z.array(publicSlotSummarySchema),
            what_to_return: z.array(publicSlotSummarySchema),
            access_summary: z.array(publicAccessSummarySchema),
            v0_check_kinds: z.array(z.string()),
            has_blind_review: z.boolean(),
            review_requirement: z.enum(['isolated_reviewer', 'different_model_family']).optional(),
            per_action_approval_count: z.number().int().nonnegative(),
            domain_tags: z.array(z.string()).default([]),
            intake_modes: z.array(publicIntakeModeSchema).default([]),
          })
          .loose(),
        versions: z.array(
          z
            .object({
              listing_id: z.uuid(),
              version: z.number().int().positive(),
              scope: z.enum(['self', 'public']),
              status: z.enum(['pending', 'listed', 'withdrawn', 'rejected', 'taken_down']),
              updated_at: z.string(),
            })
            .loose(),
        ),
        shop: z.object({ shop_id: z.string(), name: z.string() }).nullable(),
        publisher: z
          .object({
            name: z.string(),
            kind: z.enum(['individual', 'organization']),
            real_name_verified: z.boolean(),
            licenses: z.array(
              z
                .object({
                  name: z.string(),
                  number: z.string(),
                  valid_until: z.string().nullable(),
                })
                .loose(),
            ),
          })
          .loose()
          .nullable(),
        reviews: z.array(
          z
            .object({
              rating: z.number(),
              text: z.string(),
              reply: z.string().nullable(),
              created_at: z.string().nullable(),
              replied_at: z.string().nullable(),
            })
            .loose(),
        ),
        rating: z.object({ count: z.number(), average: z.number().nullable() }).loose(),
      })
      .loose(),
  })
  .loose()

export type FormalMethodDetail = z.infer<typeof formalDetailSchema>['listing']

export const methodDirectorySchema = expertListSchema.extend({
  items: z.array(z.union([itemSchema, catalogMethod])),
})
export type MethodDirectory = z.infer<typeof methodDirectorySchema>

const labelled = z.object({ label: z.string(), text: z.string() }).strict()

export const expertDetailSchema = z
  .object({
    contract_version: z.literal(1),
    expert: z
      .object({
        knowbot_id: z.string().uuid(),
        name: z.string().min(1).max(80),
        tagline: z.string().max(200),
        category: categorySchema,
        owned: z.boolean(),
        version: z.string().regex(/^[1-9][0-9]{0,5}$/),
        updated_at: z.string().min(1),
        versions: z.array(
          z
            .object({
              version: z.string().regex(/^[1-9][0-9]{0,5}$/),
              // held：待处理，所绑数据失效、别人请不了（0043 第 4.3 节）；原因只给主人
              status: z.enum(['active', 'held', 'stopped']),
              delivered_at: z.string().min(1),
              held_reason: z.string().nullable().optional(),
            })
            .strict(),
        ),
        // 空号（SDD 0037 第三节）：knowlab 测试通过、没上架的那几版；结局只给主人（用户没要 /
        // 运营审核没过），还没定的、别人看的是 null
        unlisted: z
          .array(
            z
              .object({
                version: z.string().regex(/^[1-9][0-9]{0,5}$/),
                outcome: z.enum(['declined', 'rejected']).nullable(),
              })
              .strict(),
          )
          .default([]),
        can_stop_here: z.boolean(),
        sections: z
          .object({
            can_do: z.array(labelled),
            scope: z
              .object({ does: z.string(), does_not: z.string(), elsewhere: z.string() })
              .strict(),
            data: z
              .object({
                // 清单 v2（decisions ⑭）：每件委托按你的问题提出要哪些数据、你确认；
                // 作者挑选的数据只说有几份
                asks_by_question: z.boolean().default(false),
                bound_count: z.number().int().default(0),
              })
              .strict(),
            delivers: z.array(z.object({ step: z.string(), file: z.string().nullable() }).strict()),
            // 只有所有者自己拿得到方法的步骤
            steps: z
              .array(z.object({ title: z.string(), summary: z.string() }).strict())
              .nullable(),
          })
          .strict(),
        // 公开专家才有
        publisher: z
          .object({
            name: z.string(),
            kind: z.enum(['individual', 'organization']),
            real_name_verified: z.boolean(),
            licenses: z.array(
              z
                .object({
                  name: z.string(),
                  number: z.string(),
                  valid_until: z.string().nullable(),
                })
                .strict(),
            ),
          })
          .strict()
          .nullable(),
      })
      .strict(),
  })
  .strict()

export type ExpertList = z.infer<typeof expertListSchema>
export type ExpertItem = z.infer<typeof itemSchema>
export type CategoryTree = z.infer<typeof treeSchema>
export type ExpertDetail = z.infer<typeof expertDetailSchema>['expert']
