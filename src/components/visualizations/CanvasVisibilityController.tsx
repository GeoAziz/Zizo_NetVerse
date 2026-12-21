'use client';

import { useEffect } from 'react';
import { useThree } from '@react-three/fiber';

export function CanvasVisibilityController() {
  const gl = useThree((state) => state.gl);
  const setFrameloop = useThree((state) => state.setFrameloop);

  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => {
      setFrameloop(entry.isIntersecting ? 'always' : 'never');
    });

    observer.observe(gl.domElement);
    return () => {
      observer.disconnect();
      setFrameloop('always');
    };
  }, [gl, setFrameloop]);

  return null;
}
