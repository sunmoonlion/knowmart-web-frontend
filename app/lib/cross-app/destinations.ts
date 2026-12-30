import { defineDestinations } from '@/lib/cross-app/links'

export const destinations = defineDestinations({
  'knowservice.center': { target: 'knowservice', segments: ['dashboard'], params: ['section'] },
  // 「去工作台请」：不是从工作台来时，带去工作台主页的「专家」；在那里点「请我的分身」再回来选（SDD 0032）
  'knowbench.summonFormal': {
    target: 'knowbench',
    segments: ['workbench'],
    params: ['mode', 'formal_method'],
  },
  'knowbench.methods': { target: 'knowbench', segments: ['workbench', 'methods'] },
  'knowlab.studio': { target: 'knowlab', segments: ['studio'] },
  'knowlab.methods': {
    target: 'knowlab',
    segments: ['methods'],
    params: ['method_id', 'version'],
  },
  // 交易记录只带资料、成交版和持有定位。普通导航不带业务参数。
  'knowbase.library': {
    target: 'knowbase',
    segments: ['library'],
    params: ['category', 'material', 'version_no', 'holding_id'],
  },
  // 直达那位专家：knowbench「专家」栏，请过的照旧能请（已下架的那边标「不可请」）
  'knowbench.experts': { target: 'knowbench', segments: ['workbench', 'expert'] },
})

export type DestinationKey = keyof typeof destinations
