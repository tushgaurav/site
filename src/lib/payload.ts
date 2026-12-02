import { getPayload, type Payload } from 'payload'
import config from '@/payload.config'

/**
 * Runs a Payload query for a frontend server component.
 *
 * Dev-only workaround. React records the I/O behind every `await` in a server
 * component, along with the props of the component that started that I/O. The
 * database pool is shared with the admin, so a connection is often opened while
 * an admin layout is rendering, and that layout's props include Payload's import
 * map of admin client components. A frontend page that awaits a query on that
 * connection makes React serialize them, which fails with "Could not find the
 * module … in the React Client Manifest".
 *
 * Settling a promise of our own, instead of awaiting the query's, keeps the
 * database I/O out of the page's await chain, so React never walks into it.
 * Production doesn't record any of this.
 */
export function queryPayload<T>(query: (payload: Payload) => Promise<T>): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    getPayload({ config }).then(query).then(resolve, reject)
  })
}
