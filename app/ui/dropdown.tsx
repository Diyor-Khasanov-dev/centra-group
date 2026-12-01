"use client";

import * as Select from "@radix-ui/react-select";
import { Check, ChevronDown, ChevronUp } from "lucide-react";

type Option = { value: string; label: string; lang?: string };

export function Dropdown({
  id, name, label, value, options, onChange, placeholder, required, disabled, compact = false, icon,
}: {
  id?: string;
  name?: string;
  label?: string;
  value: string;
  options: readonly Option[];
  onChange: (value: string) => void;
  placeholder?: string;
  required?: boolean;
  disabled?: boolean;
  compact?: boolean;
  icon?: React.ReactNode;
}) {
  return (
    <Select.Root name={name} value={value} onValueChange={onChange} required={required} disabled={disabled}>
      <Select.Trigger id={id} aria-label={label} className="dropdown-trigger" data-compact={compact}>
        {icon}
        <span className="dropdown-value"><Select.Value placeholder={placeholder} /></span>
        <Select.Icon asChild><ChevronDown className="dropdown-chevron" size={16} aria-hidden="true" /></Select.Icon>
      </Select.Trigger>
      <Select.Content className="dropdown-content" position="popper" sideOffset={6}
        align={compact ? "end" : "start"} collisionPadding={12}
        onEscapeKeyDown={(event) => event.stopPropagation()}>
        <Select.ScrollUpButton className="dropdown-scroll"><ChevronUp size={14} aria-hidden="true" /></Select.ScrollUpButton>
        <Select.Viewport className="dropdown-viewport">
          {options.map(({ value, label, lang }) => (
            <Select.Item className="dropdown-option" key={value} value={value} lang={lang}>
              <Select.ItemText>{label}</Select.ItemText>
              <Select.ItemIndicator><Check size={16} aria-hidden="true" /></Select.ItemIndicator>
            </Select.Item>
          ))}
        </Select.Viewport>
        <Select.ScrollDownButton className="dropdown-scroll"><ChevronDown size={14} aria-hidden="true" /></Select.ScrollDownButton>
      </Select.Content>
    </Select.Root>
  );
}
