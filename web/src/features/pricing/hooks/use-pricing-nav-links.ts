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
import { useTranslation } from 'react-i18next'

import type { TopNavLink } from '@/components/layout/types'
import { useStatus } from '@/hooks/use-status'
import { useTopNavLinks } from '@/hooks/use-top-nav-links'
import { parseHeaderNavModulesFromStatus } from '@/lib/nav-modules'
import { useAuthStore } from '@/stores/auth-store'

/**
 * Header menu of the model square pages: the products anchor, the studio
 * and the console. Each entry still follows its header module switch.
 */
export function usePricingNavLinks(): TopNavLink[] {
  const { t } = useTranslation()
  const { status } = useStatus()
  const isAuthed = useAuthStore((s) => s.auth.user != null)
  const siteLinks = useTopNavLinks()
  const modules = parseHeaderNavModulesFromStatus(
    status as Record<string, unknown> | null
  )

  const links = siteLinks.filter(
    (link) => link.hash === 'services' || link.href === '/studio'
  )
  if (modules?.console !== false) {
    links.push({
      title: t('Console'),
      href: '/dashboard',
      requiresAuth: !isAuthed,
    })
  }
  return links
}
