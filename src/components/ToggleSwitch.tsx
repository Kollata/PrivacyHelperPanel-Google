import React from 'react';

interface ToggleSwitchProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
}

export const ToggleSwitch: React.FC<ToggleSwitchProps> = ({ checked, onChange, label }) => {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className="relative inline-flex h-[26px] w-[46px] shrink-0 cursor-pointer items-center rounded-full border-none transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--m3-primary)]"
      style={{
        backgroundColor: checked ? 'var(--m3-primary)' : 'rgba(128,128,140,0.34)',
      }}
    >
      <span
        className="pointer-events-none block h-[18px] w-[18px] rounded-full shadow-sm transition-transform duration-200"
        style={{
          transform: checked ? 'translateX(24px)' : 'translateX(4px)',
          backgroundColor: checked ? 'var(--m3-on-primary)' : '#ffffff',
        }}
      />
    </button>
  );
};
