import * as RadixSlider from '@radix-ui/react-slider'

interface SliderProps {
  label: string
  value: number
  min: number
  max: number
  step?: number
  formatValue?: (val: number) => string
  onChange: (value: number) => void
}

export function Slider({
  label,
  value,
  min,
  max,
  step = 1,
  formatValue,
  onChange,
}: SliderProps) {
  return (
    <div className="y-slider-group">
      <div className="y-slider-head">
        <span className="y-slider-label">{label}</span>
        <output className="y-slider-val">{formatValue ? formatValue(value) : value}</output>
      </div>
      <RadixSlider.Root
        className="y-slider-root"
        value={[value]}
        min={min}
        max={max}
        step={step}
        onValueChange={vals => {
          if (typeof vals[0] === 'number') onChange(vals[0])
        }}
        aria-label={label}
      >
        <RadixSlider.Track className="y-slider-track">
          <RadixSlider.Range className="y-slider-range" />
        </RadixSlider.Track>
        <RadixSlider.Thumb className="y-slider-thumb" aria-label={label} />
      </RadixSlider.Root>
    </div>
  )
}
