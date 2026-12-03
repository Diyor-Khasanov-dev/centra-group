"use client";

import * as Select from "@radix-ui/react-select";
import { Check, ChevronDown, ChevronUp } from "lucide-react";

type Option = { value: string; label: string; lang?: string; icon?: React.ReactNode };

export function Dropdown({
  id, name, label, value, options, onChange, placeholder, required, disabled, compact = false, triggerText,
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
  triggerText?: string;
}) {
  return (
    <Select.Root name={name} value={value} onValueChange={onChange} required={required} disabled={disabled}>
      <Select.Trigger id={id} aria-label={label} className="dropdown-trigger" data-compact={compact}>
        {options.find((option) => option.value === value)?.icon}
        <span className="dropdown-value"><Select.Value placeholder={placeholder}>{triggerText}</Select.Value></span>
        <Select.Icon asChild><ChevronDown className="dropdown-chevron" size={16} aria-hidden="true" /></Select.Icon>
      </Select.Trigger>
      <Select.Content className="dropdown-content" position="popper" sideOffset={6}
        align={compact ? "end" : "start"} collisionPadding={12}
        onEscapeKeyDown={(event) => event.stopPropagation()}>
        <Select.ScrollUpButton className="dropdown-scroll"><ChevronUp size={14} aria-hidden="true" /></Select.ScrollUpButton>
        <Select.Viewport className="dropdown-viewport">
          {options.map(({ value, label, lang, icon }) => (
            <Select.Item className="dropdown-option" key={value} value={value} lang={lang}>
              <span className="dropdown-option-label">
                {icon}
                <Select.ItemText>{label}</Select.ItemText>
              </span>
              <Select.ItemIndicator><Check size={16} aria-hidden="true" /></Select.ItemIndicator>
            </Select.Item>
          ))}
        </Select.Viewport>
        <Select.ScrollDownButton className="dropdown-scroll"><ChevronDown size={14} aria-hidden="true" /></Select.ScrollDownButton>
      </Select.Content>
    </Select.Root>
  );
}
