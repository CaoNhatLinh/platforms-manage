import { FaInstagram } from 'react-icons/fa';
import { INSTAGRAM_GRADIENT_STOPS } from '../../../constants/colors';

let gradientCounter = 0;

/**
 * Instagram icon with gradient fill.
 * Creates a unique SVG gradient ID per instance to avoid conflicts.
 */
const InstagramGradientIcon = ({ size = 20, className = '' }) => {
  const gradientId = `ig-gradient-${++gradientCounter}`;

  return (
    <div className={`relative flex items-center justify-center ${className}`}>
      <svg width="0" height="0">
        <radialGradient id={gradientId} r="150%" cx="30%" cy="107%">
          {INSTAGRAM_GRADIENT_STOPS.map((stop, i) => (
            <stop key={i} stopColor={stop.color} offset={stop.offset} />
          ))}
        </radialGradient>
      </svg>
      <FaInstagram size={size} style={{ fill: `url(#${gradientId})` }} />
    </div>
  );
};

export default InstagramGradientIcon;
