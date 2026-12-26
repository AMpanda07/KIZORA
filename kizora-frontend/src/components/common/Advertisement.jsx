import React from 'react';

const Advertisement = () => {
  return (
    <div style={{ margin: '24px 0', textAlign: 'center' }}>
      <img
        src="/ad-placeholder.jpg"
        alt="Advertisement"
        style={{
          maxWidth: '100%',
          height: 'auto',
          borderRadius: '8px',
          background: 'linear-gradient(135deg, #1e1e2e 0%, #0a0a0f 100%)',
        }}
      />
    </div>
  );
};

export default Advertisement;