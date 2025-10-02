import React, { useEffect, useRef } from 'react';
import GLOBE from 'vanta/dist/vanta.globe.min';
import * as THREE from 'three';

export default function VantaBackground({ children }) {
  const ref = useRef(null);
  const vantaRef = useRef(null);

  useEffect(() => {
    vantaRef.current = GLOBE({
      el: ref.current,
      THREE,
      mouseControls: true,
      touchControls: true,
      minHeight: 200.0,
      minWidth: 200.0,
      scale: 1.0,
      scaleMobile: 1.0,
      color: 0x3a86ff,
      color2: 0x90e0ef,
      backgroundColor: 0xffffff
    });
    return () => vantaRef.current?.destroy();
  }, []);

  return (
    <div ref={ref} style={{ minHeight: '75vh' }} className="d-flex align-items-center justify-content-center">
      <div className="container" style={{ maxWidth: 480 }}>{children}</div>
    </div>
  );
}
