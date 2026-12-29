import * as RadixTabs from '@radix-ui/react-tabs'

interface TabItem {
  id: string
  label: string
}

interface TabsProps {
  items: TabItem[]
  value: string
  onValueChange: (val: string) => void
  ariaLabel?: string
}

export function Tabs({ items, value, onValueChange, ariaLabel = '视图切换' }: TabsProps) {
  return (
    <RadixTabs.Root value={value} onValueChange={onValueChange}>
      <RadixTabs.List className="y-tabs-list" aria-label={ariaLabel}>
        {items.map(t => (
          <RadixTabs.Trigger key={t.id} value={t.id} className="y-tab-trigger">
            {t.label}
          </RadixTabs.Trigger>
        ))}
      </RadixTabs.List>
    </RadixTabs.Root>
  )
}
