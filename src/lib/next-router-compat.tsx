'use client'

/**
 * Ponte pequena entre a API do react-router-dom usada pelas páginas e o
 * App Router do Next.js. Assim o corpo das páginas continua intacto.
 */
import NextLink from 'next/link'
import {
  usePathname,
  useRouter,
  useSearchParams as useNextSearchParams,
} from 'next/navigation'
import { useEffect, useMemo, type ComponentProps } from 'react'

type NavigateOptions = { replace?: boolean; state?: unknown }
type SearchParamsInit = ConstructorParameters<typeof URLSearchParams>[0]
type SetSearchParams = (
  next: SearchParamsInit | ((current: URLSearchParams) => SearchParamsInit),
  options?: NavigateOptions,
) => void

/** O App Router não tem `location.state`; guardamos por pathname+search. */
const stateStore = new Map<string, unknown>()

const parseTo = (to: string, currentPathname: string) => {
  const url = new URL(to, `http://local${currentPathname}`)
  return {
    href: `${url.pathname}${url.search}${url.hash}`,
    key: `${url.pathname}${url.search}`,
  }
}

export function useLocation() {
  const pathname = usePathname() || '/'
  const params = useNextSearchParams()
  const search = params.toString()
  const key = `${pathname}${search ? `?${search}` : ''}`

  return useMemo(
    () => ({
      pathname,
      search: search ? `?${search}` : '',
      hash: '',
      state: stateStore.get(key) ?? null,
      key,
    }),
    [pathname, search, key],
  )
}

export function useNavigate() {
  const router = useRouter()
  const pathname = usePathname() || '/'

  return useMemo(() => {
    const navigate = (to: string | number, options?: NavigateOptions) => {
      if (typeof to === 'number') {
        if (to === -1) router.back()
        return
      }

      const { href, key } = parseTo(to, pathname)
      if (options && 'state' in options) stateStore.set(key, options.state ?? null)
      if (options?.replace) router.replace(href, { scroll: false })
      else router.push(href)
    }
    return navigate
  }, [router, pathname])
}

export function useSearchParams(): [Readonly<URLSearchParams>, SetSearchParams] {
  const router = useRouter()
  const pathname = usePathname() || '/'
  const params = useNextSearchParams()

  const setSearchParams: SetSearchParams = (next, options) => {
    const resolved = typeof next === 'function' ? next(new URLSearchParams(params)) : next
    const query = new URLSearchParams(resolved).toString()
    const href = `${pathname}${query ? `?${query}` : ''}`
    if (options?.replace) router.replace(href, { scroll: false })
    else router.push(href, { scroll: false })
  }

  return [params, setSearchParams]
}

type CompatLinkProps = Omit<ComponentProps<typeof NextLink>, 'href'> & {
  to: string
  state?: unknown
}

export function Link({ to, state, onClick, ...rest }: CompatLinkProps) {
  const pathname = usePathname() || '/'

  return (
    <NextLink
      href={to}
      onClick={(event) => {
        if (state !== undefined) {
          const { key } = parseTo(to, pathname)
          stateStore.set(key, state ?? null)
        }
        onClick?.(event)
      }}
      {...rest}
    />
  )
}

type CompatNavLinkProps = Omit<CompatLinkProps, 'className'> & {
  end?: boolean
  className?: string | ((props: { isActive: boolean }) => string)
}

export function NavLink({ to, end, className, ...rest }: CompatNavLinkProps) {
  const pathname = usePathname() || '/'
  const isActive = end ? pathname === to : pathname === to || pathname.startsWith(`${to}/`)
  const resolved = typeof className === 'function' ? className({ isActive }) : className

  return <Link to={to} className={resolved} {...rest} />
}

export function Navigate({
  to,
  replace = false,
  state,
}: {
  to: string
  replace?: boolean
  state?: unknown
}) {
  const router = useRouter()
  const pathname = usePathname() || '/'
  const { href, key } = parseTo(to, pathname)
  const stateKey = JSON.stringify(state ?? null)

  useEffect(() => {
    stateStore.set(key, stateKey === 'null' ? null : JSON.parse(stateKey))
    if (replace) router.replace(href)
    else router.push(href)
  }, [href, key, replace, router, stateKey])

  return null
}
