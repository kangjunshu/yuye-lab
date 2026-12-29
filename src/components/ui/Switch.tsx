import * as RadixSwitch from '@radix-ui/react-switch'

interface SwitchProps {
  label: string
  checked: boolean
  onCheckedChange: (checked: boolean) => void
}

export function Switch({ label, checked, onCheckedChange }: SwitchProps) {
  return (
    <label className="y-switch-row">
      <span className="y-switch-label">{label}</span>
      <RadixSwitch.Root
        className="y-switch-root"
        checked={checked}
        onCheckedChange={onCheckedChange}
      >
        <RadixSwitch.Thumb className="y-switch-thumb" />
      </RadixSwitch.Root>
    </label>
  )
}
