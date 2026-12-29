import { useState, type ReactNode } from 'react'
import * as RadixCollapsible from '@radix-ui/react-collapsible'
import { ChevronDown } from 'lucide-react'

interface CollapsibleProps {
  title: string
  defaultOpen?: boolean
  children: ReactNode
}

export function Collapsible({ title, defaultOpen = false, children }: CollapsibleProps) {
  const [open, setOpen] = useState(defaultOpen)
  return (
    <RadixCollapsible.Root className="y-collapse" open={open} onOpenChange={setOpen}>
      <RadixCollapsible.Trigger className="y-collapse-trigger">
        <span>{title}</span>
        <ChevronDown className="icon chev" style={{ width: 16, height: 16 }} />
      </RadixCollapsible.Trigger>
      <RadixCollapsible.Content className="y-collapse-body">
        {children}
      </RadixCollapsible.Content>
    </RadixCollapsible.Root>
  )
}
