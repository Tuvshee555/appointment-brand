'use client'

import { withBasePath } from '@/lib/base-path'

/** Opens the chatbot on this page; without JavaScript it is a link to the page that opens with it. */
export function OpenChatButton({ className, children }: { className?: string; children: React.ReactNode }) {
  return (
    <a
      href={withBasePath('/?chat=1')}
      className={className}
      onClick={(e) => {
        e.preventDefault()
        window.dispatchEvent(new Event('suvd:open-chat'))
      }}
    >
      {children}
    </a>
  )
}
