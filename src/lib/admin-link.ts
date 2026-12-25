import { withBasePath } from './base-path'

/** Address that opens the demo admin at `next` with one press (app/admin/demo). Use it in a plain <a>. */
export const adminDemoHref = (next = '/admin') => withBasePath(`/admin/demo?next=${encodeURIComponent(next)}`)
