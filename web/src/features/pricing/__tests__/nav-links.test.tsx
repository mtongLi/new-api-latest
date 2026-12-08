/*
Copyright (C) 2023-2026 QuantumNous

This program is free software: you can redistribute it and/or modify
it under the terms of the GNU Affero General Public License as
published by the Free Software Foundation, either version 3 of the
License, or (at your option) any later version.

This program is distributed in the hope that it will be useful,
but WITHOUT ANY WARRANTY; without even the implied warranty of
MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE. See the
GNU Affero General Public License for more details.

You should have received a copy of the GNU Affero General Public License
along with this program. If not, see <https://www.gnu.org/licenses/>.

For commercial licensing, please contact support@quantumnous.com
*/
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { renderHook } from '@testing-library/react'
import type { ReactNode } from 'react'
import { afterEach, describe, expect, it } from 'vitest'

import { STATUS_QUERY_KEY } from '@/lib/status-query'
import { useAuthStore } from '@/stores/auth-store'

import { usePricingNavLinks } from '../hooks/use-pricing-nav-links'

function renderLinks(status: Record<string, unknown>) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false, staleTime: Infinity } },
  })
  client.setQueryData(STATUS_QUERY_KEY, status)
  const wrapper = (props: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{props.children}</QueryClientProvider>
  )
  return renderHook(() => usePricingNavLinks(), { wrapper }).result.current
}

afterEach(() => {
  useAuthStore.getState().auth.reset()
  localStorage.clear()
})

describe('usePricingNavLinks', () => {
  it('lists only the products anchor, the studio and the console', () => {
    const links = renderLinks({})

    expect(links.map((link) => [link.title, link.href, link.hash])).toEqual([
      ['Products', '/', 'services'],
      ['Studio', '/studio', undefined],
      ['Console', '/dashboard', undefined],
    ])
  })

  it('asks visitors to sign in before opening the console', () => {
    const links = renderLinks({})

    expect(links.find((link) => link.href === '/dashboard')?.requiresAuth).toBe(
      true
    )
  })

  it('leaves out entries whose header module is disabled', () => {
    const links = renderLinks({
      HeaderNavModules: JSON.stringify({ studio: false, console: false }),
    })

    expect(links.map((link) => link.title)).toEqual(['Products'])
  })
})
