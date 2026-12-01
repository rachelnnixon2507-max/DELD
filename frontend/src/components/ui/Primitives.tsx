import React from 'react';
import { AlertTriangle, CheckCircle2, Info, XCircle } from 'lucide-react';

export const Button: React.FC<
  React.ButtonHTMLAttributes<HTMLButtonElement> & {
    variant?: 'primary' | 'secondary' | 'ghost' | 'amber' | 'danger' | 'signal';
    size?: 'sm' | 'md' | 'lg';
  }
> = ({ variant = 'primary', size = 'md', className = '', children, ...props }) => {
  const base =
    'inline-flex items-center justify-center gap-2 font-medium rounded-[6px] transition-colors duration-150 ease-out disabled:opacity-40 disabled:cursor-not-allowed focus:outline-none focus:border-white';

  const variants = {
    // Signature Resend Ghost-on-Black CTA: 1px #292d30 border, white text, hover border -> white
    primary: 'bg-transparent border border-[#292d30] hover:border-white text-white',
    secondary: 'bg-[#000000] border border-[#292d30] hover:border-[#abafb4] text-[#f0f0f0]',
    ghost: 'bg-transparent border border-transparent text-[#f0f0f0] hover:text-white',
    // Keep 'amber' alias mapped cleanly to Resend hairline style with amber indicator accent
    amber: 'bg-transparent border border-[#292d30] hover:border-[#ffca16] text-white',
    signal: 'bg-[#3b9eff] hover:bg-[#3b9eff]/90 border border-[#3b9eff] text-white',
    danger: 'bg-transparent border border-[#292d30] hover:border-[#ff9592] text-[#ff9592]',
  };

  const sizes = {
    sm: 'text-[13px] px-3 py-1.5',
    md: 'text-[14px] px-4 py-2.5',
    lg: 'text-[14px] px-5 py-3',
  };

  return (
    <button className={`${base} ${variants[variant]} ${sizes[size]} ${className}`} {...props}>
      {children}
    </button>
  );
};

export const Card: React.FC<{
  children: React.ReactNode;
  className?: string;
  glow?: boolean;
  id?: string;
}> = ({ children, className = '', id }) => (
  <div id={id} className={`bg-[#000000] border border-[#292d30] rounded-[16px] ${className}`}>
    {children}
  </div>
);

export const Badge: React.FC<{
  children: React.ReactNode;
  tone?: 'violet' | 'amber' | 'success' | 'warning' | 'error' | 'neutral';
  className?: string;
}> = ({ children, tone = 'neutral', className = '' }) => {
  const tones = {
    violet: 'text-[#9281f7] border-[#292d30]',
    amber: 'text-[#ffca16] border-[#292d30]',
    success: 'text-[#3ad389] border-[#292d30]',
    warning: 'text-[#ffca16] border-[#292d30]',
    error: 'text-[#ff9592] border-[#292d30]',
    neutral: 'text-[#a1a4a5] border-[#292d30]',
  };
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-[6px] bg-[#000000] text-[12px] font-mono border ${tones[tone]} ${className}`}
    >
      {children}
    </span>
  );
};

export const StatusDot: React.FC<{
  color: 'green' | 'blue' | 'violet' | 'red' | 'amber';
  label: string;
}> = ({ color, label }) => {
  const dots = {
    green: 'bg-[#3ad389]',
    blue: 'bg-[#70b8ff]',
    violet: 'bg-[#baa7ff]',
    red: 'bg-[#ff9592]',
    amber: 'bg-[#ffca16]',
  };
  return (
    <span className="inline-flex items-center gap-2 font-mono text-[12px] text-[#a1a4a5]">
      <span className={`w-1.5 h-1.5 rounded-full ${dots[color]}`} />
      <span>{label}</span>
    </span>
  );
};

export const StatusBanner: React.FC<{
  tone: 'success' | 'warning' | 'error' | 'info';
  title: string;
  message: string;
}> = ({ tone, title, message }) => {
  const cfg = {
    success: { iconColor: 'text-[#3ad389]', Icon: CheckCircle2 },
    warning: { iconColor: 'text-[#ffca16]', Icon: AlertTriangle },
    error: { iconColor: 'text-[#ff9592]', Icon: XCircle },
    info: { iconColor: 'text-[#9281f7]', Icon: Info },
  }[tone];
  const Icon = cfg.Icon;
  return (
    <div className="flex items-start gap-3 p-4 rounded-[16px] bg-[#000000] border border-[#292d30]">
      <Icon className={`w-4 h-4 mt-0.5 shrink-0 ${cfg.iconColor}`} />
      <div className="text-[13px] leading-relaxed">
        <div className="font-medium text-white">{title}</div>
        <div className="text-[#a1a4a5] mt-0.5">{message}</div>
      </div>
    </div>
  );
};

export const EmptyState: React.FC<{
  icon: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
}> = ({ icon, title, description, action }) => (
  <div className="flex flex-col items-center justify-center text-center p-10 rounded-[16px] border border-[#292d30] bg-[#000000]">
    <div className="w-10 h-10 rounded-[16px] iris-icon-box flex items-center justify-center text-white mb-4">
      {icon}
    </div>
    <h3 className="text-sm font-medium text-white">{title}</h3>
    <p className="text-[13px] text-[#a1a4a5] max-w-sm mt-1.5 leading-relaxed">{description}</p>
    {action && <div className="mt-5">{action}</div>}
  </div>
);

