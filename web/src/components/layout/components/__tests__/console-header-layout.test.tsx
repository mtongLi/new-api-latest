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
import {
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
  RouterProvider,
} from '@tanstack/react-router'
import { render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'

import { STATUS_QUERY_KEY } from '@/lib/status-query'
import { useAuthStore } from '@/stores/auth-store'

import { ConsoleHeaderLayout } from '../console-header-layout'

async function renderLayout() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false, staleTime: Infinity } },
  })
  client.setQueryData(STATUS_QUERY_KEY, {})
  const root = createRootRoute()
  const page = createRoute({
    getParentRoute: () => root,
    path: '/pricing',
    component: () => (
      <ConsoleHeaderLayout>
        <p>page body</p>
      </ConsoleHeaderLayout>
    ),
  })
  const router = createRouter({
    routeTree: root.addChildren([page]),
    history: createMemoryHistory({ initialEntries: ['/pricing'] }),
  })
  render(
    <QueryClientProvider client={client}>
      <RouterProvider router={router} />
    </QueryClientProvider>
  )
  await router.load()
  await screen.findByText('page body')
}

afterEach(() => {
  useAuthStore.getState().auth.reset()
  localStorage.clear()
})

describe('ConsoleHeaderLayout', () => {
  it('shows the console top bar with its menu links and no sidebar toggle', async () => {
    await renderLayout()

    expect(screen.getByRole('link', { name: 'Model Factory' })).toHaveAttribute(
      'href',
      '/pricing'
    )
    expect(
      screen.queryByRole('button', { name: /toggle sidebar/i })
    ).not.toBeInTheDocument()
    expect(screen.getByRole('main')).toHaveTextContent('page body')
  })

  it('offers visitors a sign-in link instead of the profile menu', async () => {
    await renderLayout()

    expect(screen.getByText('Sign in').closest('a')).toHaveAttribute(
      'href',
      '/sign-in'
    )
  })
})
