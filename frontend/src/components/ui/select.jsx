import { cn } from '../../lib/utils.js';

export function Select({
  id,
  name,
  value,
  onValueChange,
  placeholder = 'Select an option',
  items = [],
  disabled = false,
  required = false,
  className,
  ...props
}) {
  return (
    <select
      id={id}
      name={name}
      value={value ?? ''}
      onChange={(event) => onValueChange?.(event.target.value)}
      disabled={disabled}
      required={required}
      className={cn('orbit-select', className)}
      {...props}
    >
      {placeholder && (
        <option value="" disabled={required}>
          {placeholder}
        </option>
      )}
      {items.map((item) => (
        <option key={item.value} value={String(item.value)}>
          {item.label}
        </option>
      ))}
    </select>
  );
}
