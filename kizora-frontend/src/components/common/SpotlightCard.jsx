import React from 'react';

/**
 * Aceternity UI style spotlight container.
 * Tracks the mouse and exposes --mx / --my custom properties which drive
 * the radial glow in the .spotlight-card CSS class.
 */
export function SpotlightCard({ children, className = '', as: Tag = 'div', ...rest }) {
  const ref = React.useRef(null);

  const handleMouseMove = (e) => {
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    el.style.setProperty('--mx', `${e.clientX - rect.left}px`);
    el.style.setProperty('--my', `${e.clientY - rect.top}px`);
  };

  return (
    <Tag ref={ref} onMouseMove={handleMouseMove} className={`spotlight-card ${className}`} {...rest}>
      {children}
    </Tag>
  );
}

export default SpotlightCard;
