// @vitest-environment node
import { NextRequest, NextResponse } from 'next/server'
import { describe, expect, it, vi } from 'vitest'

import proxy from '@/proxy'

vi.mock('@/env/server', () => ({ serverEnv: { APP_ORIGIN: 'https://knowmart.example.test' } }))
vi.mock('next-intl/middleware', () => ({ default: () => () => NextResponse.next() }))

const site = 'https://knowmart.example.test'
const old = 'from=knowbench&ref=123&title=private-question&problem=private-gap'

describe('market publishing links', () => {
  it.each([
    ['/zh-CN/publish/expert', old],
    ['/en/publish/knowledge', old],
    ['/en/publish/expert', 'title=&title=private-question&problem=private-gap'],
    ['/zh-CN/publish/expert', 'ref=123&task=abc&gap=private-gap'],
    ['/zh-CN/publish/expert', 'from=knowbench&ref=123'],
    ['/zh-CN/publish/expert', 'from=other&from=knowbench&ref=123'],
    ['/en/publish/expert', '%70roblem=private-gap&next=https%3A%2F%2Felsewhere.example.test'],
  ])('clears old parameters before rendering %s?%s', (path, query) => {
    const result = proxy(new NextRequest('https://proxy.example.test' + path + '?' + query))
    expect(result.status).toBe(303)
    expect(result.headers.get('location')).toBe(site + path)
    expect(result.headers.get('referrer-policy')).toBe('no-referrer')
    expect(result.headers.get('cache-control')).toContain('no-store')
    expect(result.headers.get('content-security-policy')).toContain("frame-ancestors 'none'")
    expect(result.body).toBeNull()
  })
  it.each([
    '/zh-CN/publish/expert',
    '/en/publish/knowledge?_rsc=123',
    '/zh-CN/publish/expert?from=knowlab',
    '/en/demands/123?' + old,
    '/zh-CN/resume?ref=abc',
  ])('leaves independent navigation unchanged for %s', (path) => {
    expect(proxy(new NextRequest(site + path)).headers.get('location')).toBeNull()
  })
})
