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
import { render, screen, within } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'

import { SidebarProvider } from '@/components/ui/sidebar'
import { LayoutProvider } from '@/context/layout-provider'
import { SearchProvider } from '@/context/search-provider'
import { STATUS_QUERY_KEY } from '@/lib/status-query'

import { AppHeader } from '../app-header'

async function renderConsoleHeader() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false, staleTime: Infinity } },
  })
  client.setQueryData(STATUS_QUERY_KEY, {})
  const root = createRootRoute()
  const page = createRoute({
    getParentRoute: () => root,
    path: '/dashboard',
    component: () => (
      <LayoutProvider>
        <SearchProvider>
          <SidebarProvider>
            <AppHeader
              showNotifications={false}
              showProfileDropdown={false}
              showConfigDrawer={false}
            />
          </SidebarProvider>
        </SearchProvider>
      </LayoutProvider>
    ),
  })
  const router = createRouter({
    routeTree: root.addChildren([page]),
    history: createMemoryHistory({ initialEntries: ['/dashboard'] }),
  })
  render(
    <QueryClientProvider client={client}>
      <RouterProvider router={router} />
    </QueryClientProvider>
  )
  await router.load()
  return screen.findByRole('navigation')
}

afterEach(() => {
  localStorage.clear()
})

describe('AppHeader menu', () => {
  it('names the pricing link Model Square inside the console', async () => {
    const nav = await renderConsoleHeader()

    expect(
      within(nav).getByRole('link', { name: 'Model Square' })
    ).toHaveAttribute('href', '/pricing')
    expect(
      within(nav).queryByRole('link', { name: 'Model Factory' })
    ).not.toBeInTheDocument()
  })
})
