import React, { useEffect, useRef } from 'react';
import { useApp } from '@/contexts/AppContext';

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  opacity: number;
  hue: number;
}

export function AnimatedBackground() {
  const { visualTheme } = useApp();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const particlesRef = useRef<Particle[]>([]);
  const animationRef = useRef<number>();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const resizeCanvas = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };

    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);

    // Initialize particles based on theme
    const initParticles = () => {
      const count = visualTheme === 'neon' ? 50 : 30;
      particlesRef.current = [];

      for (let i = 0; i < count; i++) {
        particlesRef.current.push({
          x: Math.random() * canvas.width,
          y: Math.random() * canvas.height,
          vx: (Math.random() - 0.5) * 0.5,
          vy: (Math.random() - 0.5) * 0.5,
          size: Math.random() * 4 + 2,
          opacity: Math.random() * 0.5 + 0.2,
          hue: visualTheme === 'aurora' 
            ? 120 + Math.random() * 100 // Green to blue
            : 280 + Math.random() * 80  // Purple to pink for neon
        });
      }
    };

    initParticles();

    const animate = () => {
      if (!ctx || !canvas) return;
      
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      particlesRef.current.forEach((particle, i) => {
        // Update position
        particle.x += particle.vx;
        particle.y += particle.vy;

        // Wrap around edges
        if (particle.x < 0) particle.x = canvas.width;
        if (particle.x > canvas.width) particle.x = 0;
        if (particle.y < 0) particle.y = canvas.height;
        if (particle.y > canvas.height) particle.y = 0;

        // Draw particle
        if (visualTheme === 'aurora') {
          // Aurora: soft, glowing orbs
          const gradient = ctx.createRadialGradient(
            particle.x, particle.y, 0,
            particle.x, particle.y, particle.size * 10
          );
          gradient.addColorStop(0, `hsla(${particle.hue}, 80%, 60%, ${particle.opacity})`);
          gradient.addColorStop(0.5, `hsla(${particle.hue}, 70%, 50%, ${particle.opacity * 0.5})`);
          gradient.addColorStop(1, `hsla(${particle.hue}, 60%, 40%, 0)`);
          
          ctx.fillStyle = gradient;
          ctx.beginPath();
          ctx.arc(particle.x, particle.y, particle.size * 10, 0, Math.PI * 2);
          ctx.fill();
        } else if (visualTheme === 'neon') {
          // Neon: sharp, glowing particles with trails
          ctx.shadowBlur = 20;
          ctx.shadowColor = `hsla(${particle.hue}, 100%, 60%, ${particle.opacity})`;
          
          ctx.fillStyle = `hsla(${particle.hue}, 100%, 70%, ${particle.opacity})`;
          ctx.beginPath();
          ctx.arc(particle.x, particle.y, particle.size, 0, Math.PI * 2);
          ctx.fill();

          // Draw connecting lines to nearby particles
          particlesRef.current.slice(i + 1).forEach(other => {
            const dx = particle.x - other.x;
            const dy = particle.y - other.y;
            const dist = Math.sqrt(dx * dx + dy * dy);

            if (dist < 150) {
              ctx.strokeStyle = `hsla(${particle.hue}, 100%, 60%, ${(1 - dist / 150) * 0.2})`;
              ctx.lineWidth = 1;
              ctx.beginPath();
              ctx.moveTo(particle.x, particle.y);
              ctx.lineTo(other.x, other.y);
              ctx.stroke();
            }
          });

          ctx.shadowBlur = 0;
        }

        // Slowly shift hue for dynamic effect
        particle.hue += 0.1;
        if (visualTheme === 'aurora' && particle.hue > 220) particle.hue = 120;
        if (visualTheme === 'neon' && particle.hue > 360) particle.hue = 280;
      });

      animationRef.current = requestAnimationFrame(animate);
    };

    if (visualTheme === 'aurora' || visualTheme === 'neon') {
      animate();
    }

    return () => {
      window.removeEventListener('resize', resizeCanvas);
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
    };
  }, [visualTheme]);

  if (visualTheme !== 'aurora' && visualTheme !== 'neon') {
    return null;
  }

  return (
    <canvas
      ref={canvasRef}
      className="fixed inset-0 pointer-events-none z-0"
      style={{ mixBlendMode: visualTheme === 'neon' ? 'screen' : 'soft-light' }}
    />
  );
}
