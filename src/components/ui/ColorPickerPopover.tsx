import * as Popover from '@radix-ui/react-popover'
import { HexColorPicker } from 'react-colorful'
import { normalizeHex } from '../../utils/color'

interface ColorPickerPopoverProps {
  color: string
  label?: string
  onChange: (hex: string) => void
}

export function ColorPickerPopover({ color, label, onChange }: ColorPickerPopoverProps) {
  const safeHex = normalizeHex(color)
  return (
    <Popover.Root>
      <Popover.Trigger asChild>
        <button type="button" className="y-color-trigger" aria-label={label ? `选择${label}` : '选择颜色'}>
          <span className="y-color-swatch" style={{ background: safeHex }} />
          <span>{safeHex}</span>
        </button>
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content className="y-popover-content" sideOffset={8} align="start">
          <HexColorPicker color={safeHex} onChange={next => onChange(next.toUpperCase())} />
          <input
            type="text"
            className="ctrl-input mono"
            aria-label="HEX 色值"
            value={color}
            onChange={e => onChange(e.target.value)}
          />
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  )
}
