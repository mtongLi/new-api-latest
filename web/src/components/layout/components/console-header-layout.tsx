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
import { CommandMenu } from '@/components/command-menu'
import { SkipToMain } from '@/components/skip-to-main'
import { SearchProvider } from '@/context/search-provider'
import { useAuthStore } from '@/stores/auth-store'

import { AppHeader } from './app-header'

type ConsoleHeaderLayoutProps = {
  children: React.ReactNode
}

/**
 * The console's top bar over a page without the console sidebar, for pages
 * that visitors may also open (such as the model square). The sidebar
 * layout drawer and the console search are signed-in only.
 */
export function ConsoleHeaderLayout(props: ConsoleHeaderLayoutProps) {
  const signedIn = useAuthStore((s) => !!s.auth.user)

  return (
    <SearchProvider>
      <div className='bg-background text-foreground relative min-h-svh overflow-x-clip'>
        <SkipToMain />
        <div className='bg-background/80 sticky top-0 z-40 border-b backdrop-blur-xl'>
          <AppHeader
            showSidebarTrigger={false}
            showConfigDrawer={false}
            showSearch={signedIn}
          />
        </div>
        <main id='content'>{props.children}</main>
      </div>
      {signedIn && <CommandMenu />}
    </SearchProvider>
  )
}
