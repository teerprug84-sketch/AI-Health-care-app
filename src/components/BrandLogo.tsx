import React from 'react';
import {
  Activity,
  Baby,
  Bone,
  Brain,
  Ear,
  Eye,
  HeartHandshake,
  HeartPulse,
  ShieldPlus,
  Smile,
  Stethoscope,
} from 'lucide-react';

interface BrandLogoProps {
  size?: 'sm' | 'md' | 'lg';
  animated?: boolean;
  className?: string;
}

export const BrandLogo: React.FC<BrandLogoProps> = ({
  size = 'md',
  animated = false,
  className = '',
}) => {
  const dimensions =
    size === 'lg' ? 'w-24 h-24' : size === 'sm' ? 'w-8 h-8' : 'w-10 h-10';

  return (
    <div className={`relative inline-flex items-center justify-center shrink-0 ${dimensions} ${className}`}>
      {animated && (
        <span
          aria-hidden="true"
          className="absolute inset-0 rounded-2xl bg-sky-500/20 animate-heart-ring"
        />
      )}
      <div className="relative flex items-center justify-center w-full h-full rounded-2xl bg-gradient-to-br from-[#0F274D] to-[#0B1933] border border-sky-400/30 shadow-lg shadow-sky-950/50">
        <svg
          viewBox="0 0 48 48"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="w-[74%] h-[74%]"
          aria-label="AI Health Care medical heart pulse logo"
        >
          {/* Medical Heart */}
          <path
            d="M24 40.5C24 40.5 7 30.2 7 18.2C7 12.6 11.4 8.5 16.6 8.5C19.8 8.5 22.4 10.1 24 12.4C25.6 10.1 28.2 8.5 31.4 8.5C36.6 8.5 41 12.6 41 18.2C41 30.2 24 40.5 24 40.5Z"
            fill="#1D9BF0"
            fillOpacity="0.16"
            stroke="#38BDF8"
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          {/* ECG Pulse Line */}
          <path
            d="M11 23.5H17.2L20.1 17L23.5 30L26.9 19.5L29.6 23.5H37"
            stroke="#E0F2FE"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
            className={animated ? 'animate-ecg-sweep' : ''}
          />
        </svg>
      </div>
    </div>
  );
};

export const SpecializationIcon: React.FC<{
  iconName: string;
  className?: string;
}> = ({ iconName, className = 'w-5 h-5' }) => {
  switch (iconName) {
    case 'Stethoscope':
      return <Stethoscope className={className} />;
    case 'HeartPulse':
      return <HeartPulse className={className} />;
    case 'ShieldPlus':
      return <ShieldPlus className={className} />;
    case 'Smile':
      return <Smile className={className} />;
    case 'Baby':
      return <Baby className={className} />;
    case 'Bone':
      return <Bone className={className} />;
    case 'Brain':
      return <Brain className={className} />;
    case 'HeartHandshake':
      return <HeartHandshake className={className} />;
    case 'Eye':
      return <Eye className={className} />;
    case 'Ear':
      return <Ear className={className} />;
    default:
      return <Activity className={className} />;
  }
};
