import React, { useRef, useState, useEffect, useMemo } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls, Float, Text, MeshTransmissionMaterial, Environment, ContactShadows, Html } from '@react-three/drei';
import { EffectComposer, Bloom, ChromaticAberration, Noise } from '@react-three/postprocessing';
import * as THREE from 'three';
import gsap from 'gsap';
import { motion, AnimatePresence } from 'framer-motion';
import './App.css';

// --- PARTICLE FIELD ---
function ParticleScatter({ count = 3000 }) {
  const points = useRef();
  
  const [positions, colors] = useMemo(() => {
    const pos = new Float32Array(count * 3);
    const col = new Float32Array(count * 3);
    const colorOptions = [new THREE.Color('#00f0ff'), new THREE.Color('#7000ff'), new THREE.Color('#ff0055')];

    for (let i = 0; i < count; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 40;
      pos[i * 3 + 1] = (Math.random() - 0.5) * 40;
      pos[i * 3 + 2] = (Math.random() - 0.5) * 40;

      const c = colorOptions[Math.floor(Math.random() * colorOptions.length)];
      col[i * 3] = c.r;
      col[i * 3 + 1] = c.g;
      col[i * 3 + 2] = c.b;
    }
    return [pos, col];
  }, [count]);

  useFrame((state) => {
    if (points.current) {
      points.current.rotation.y = state.clock.getElapsedTime() * 0.05;
      points.current.rotation.x = Math.sin(state.clock.getElapsedTime() * 0.03) * 0.1;
    }
  });

  return (
    <points ref={points}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" count={positions.length / 3} array={positions} itemSize={3} />
        <bufferAttribute attach="attributes-color" count={colors.length / 3} array={colors} itemSize={3} />
      </bufferGeometry>
      <pointsMaterial size={0.08} vertexColors transparent opacity={0.8} blending={THREE.AdditiveBlending} />
    </points>
  );
}

// --- INTERACTIVE 3D PROJECT CARD (FLAVOR SPIN & EXPLODED VIEW) ---
function ProjectCard({ position, rotation, title, category, index, activeIndex, setActiveIndex, exploded }) {
  const meshRef = useRef();
  const [hovered, setHovered] = useState(false);
  const isActive = activeIndex === index;

  useFrame((state, delta) => {
    if (meshRef.current) {
      meshRef.current.rotation.y += hovered ? 0.03 : 0.005;
      meshRef.current.rotation.x = THREE.MathUtils.lerp(meshRef.current.rotation.x, hovered ? 0.2 : 0, 0.1);

      const targetX = position[0] + (exploded ? (index % 2 === 0 ? -2.5 : 2.5) : 0);
      const targetY = position[1] + (exploded ? (index < 2 ? 2 : -2) : 0);
      const targetZ = position[2] + (exploded ? (index === 0 ? 3 : -3) : 0);

      meshRef.current.position.x = THREE.MathUtils.lerp(meshRef.current.position.x, targetX, 0.08);
      meshRef.current.position.y = THREE.MathUtils.lerp(meshRef.current.position.y, targetY, 0.08);
      meshRef.current.position.z = THREE.MathUtils.lerp(meshRef.current.position.z, targetZ, 0.08);
    }
  });

  return (
    <group position={position} rotation={rotation}>
      <Float speed={3} rotationIntensity={0.5} floatIntensity={1}>
        <mesh
          ref={meshRef}
          onPointerOver={() => setHovered(true)}
          onPointerOut={() => setHovered(false)}
          onClick={() => setActiveIndex(index)}
        >
          <boxGeometry args={[3.2, 4.2, 0.4]} />
          <MeshTransmissionMaterial
            backside
            samples={16}
            resolution={512}
            transmission={0.95}
            roughness={0.1}
            thickness={1.2}
            iof={1.5}
            chromaticAberration={0.3}
            anisotropy={0.3}
            color={isActive ? '#00f0ff' : hovered ? '#ff0055' : '#1a1a2e'}
          />
        </mesh>

        <Html position={[0, -2.6, 0.5]} center distanceFactor={10}>
          <div className={`project-label ${isActive ? 'active' : ''}`}>
            <span className="project-category">{category}</span>
            <h3>{title}</h3>
          </div>
        </Html>
      </Float>
    </group>
  );
}

// --- CENTRAL HERO OBJECT (PORTAL / TORUS KNOT) ---
function PortalObject({ scrollProgress }) {
  const portalRef = useRef();

  useFrame((state) => {
    if (portalRef.current) {
      portalRef.current.rotation.x = state.clock.getElapsedTime() * 0.2;
      portalRef.current.rotation.y = state.clock.getElapsedTime() * 0.3 + scrollProgress * Math.PI;
      const scale = 1 + scrollProgress * 1.5;
      portalRef.current.scale.set(scale, scale, scale);
    }
  });

  return (
    <group ref={portalRef}>
      <mesh>
        <torusKnotGeometry args={[2, 0.6, 128, 32]} />
        <MeshTransmissionMaterial
          samples={24}
          resolution={1024}
          transmission={0.98}
          roughness={0.05}
          thickness={2.5}
          ior={1.6}
          chromaticAberration={0.5}
          color="#00f0ff"
          emissive="#0044ff"
          emissiveIntensity={0.3}
        />
      </mesh>
    </group>
  );
}

// --- MAIN 3D SCENE ---
function Scene({ scrollProgress, activeIndex, setActiveIndex, exploded }) {
  return (
    <>
      <color attach="background" args={['#030308']} />
      <ambientLight intensity={0.8} />
      <directionalLight position={[10, 20, 15]} intensity={2} color="#00f0ff" />
      <pointLight position={[-10, -10, -10]} intensity={1.5} color="#ff0055" />
      <Environment preset="night" />

      <ParticleScatter />

      <PortalObject scrollProgress={scrollProgress} />

      <ProjectCard 
        position={[-5, 2, -1]} 
        rotation={[0, 0.3, 0]} 
        title="Neural Vision AI" 
        category="Deep Learning / 3D" 
        index={0} 
        activeIndex={activeIndex} 
        setActiveIndex={setActiveIndex} 
        exploded={exploded} 
      />
      <ProjectCard 
        position={[5, 2, -1]} 
        rotation={[0, -0.3, 0]} 
        title="Quantum Engine" 
        category="WebGPU / Shaders" 
        index={1} 
        activeIndex={activeIndex} 
        setActiveIndex={setActiveIndex} 
        exploded={exploded} 
      />
      <ProjectCard 
        position={[-5, -3, 0]} 
        rotation={[0, 0.1, 0]} 
        title="CyberSpace UI" 
        category="Immersive Experience" 
        index={2} 
        activeIndex={activeIndex} 
        setActiveIndex={setActiveIndex} 
        exploded={exploded} 
      />
      <ProjectCard 
        position={[5, -3, 0]} 
        rotation={[0, -0.1, 0]} 
        title="MetaVerse Nexus" 
        category="Spatial Computing" 
        index={3} 
        activeIndex={activeIndex} 
        setActiveIndex={setActiveIndex} 
        exploded={exploded} 
      />

      <EffectComposer>
        <Bloom intensity={1.2} luminanceThreshold={0.2} luminanceSmoothing={0.9} />
        <ChromaticAberration offset={[0.002, 0.002]} />
        <Noise opacity={0.03} />
      </EffectComposer>
    </>
  );
}

// --- CUSTOM CURSOR ---
function CustomCursor() {
  const cursorRef = useRef();
  const followerRef = useRef();

  useEffect(() => {
    const onMouseMove = (e) => {
      const { clientX, clientY } = e;
      if (cursorRef.current && followerRef.current) {
        cursorRef.current.style.transform = `translate3d(${clientX}px, ${clientY}px, 0)`;
        followerRef.current.style.transform = `translate3d(${clientX}px, ${clientY}px, 0)`;
      }
    };
    window.addEventListener('mousemove', onMouseMove);
    return () => window.removeEventListener('mousemove', onMouseMove);
  }, []);

  return (
    <>
      <div ref={cursorRef} className="custom-cursor" />
      <div ref={followerRef} className="cursor-follower" />
    </>
  );
}

// --- SMOOTH LOADER ---
function Loader({ onComplete }) {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setProgress((prev) => {
        if (prev >= 100) {
          clearInterval(interval);
          setTimeout(onComplete, 400);
          return 100;
        }
        return prev + 4;
      });
    }, 30);
    return () => clearInterval(interval);
  }, [onComplete]);

  return (
    <motion.div 
      className="loader-overlay"
      exit={{ opacity: 0, scale: 1.1 }}
      transition={{ duration: 0.8, ease: [0.76, 0, 0.24, 1] }}
    >
      <div className="loader-content">
        <div className="loader-title">INITIALIZING NEXUS</div>
        <div className="loader-bar-container">
          <div className="loader-bar-fill" style={{ width: `${progress}%` }} />
        </div>
        <div className="loader-counter">{progress}%</div>
      </div>
    </motion.div>
  );
}

// --- MAIN APP COMPONENT ---
export default function App() {
  const [loaded, setLoaded] = useState(false);
  const [scrollProgress, setScrollProgress] = useState(0);
  const [activeIndex, setActiveIndex] = useState(0);
  const [exploded, setExploded] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      const totalScroll = document.documentElement.scrollHeight - window.innerHeight;
      const currentScroll = window.scrollY;
      const progress = totalScroll > 0 ? currentScroll / totalScroll : 0;
      setScrollProgress(progress);
      setExploded(progress > 0.2);
    };

    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  return (
    <div className="app-container">
      <CustomCursor />
      
      <AnimatePresence>
        {!loaded && <Loader onComplete={() => setLoaded(true)} />}
      </AnimatePresence>

      <div className="canvas-wrapper">
        <Canvas 
          camera={{ position: [0, 0, 10], fov: 60 }}
          dpr={[1, 2]}
          gl={{ antialias: true, alpha: false, powerPreference: "high-performance" }}
        >
          <Scene 
            scrollProgress={scrollProgress} 
            activeIndex={activeIndex} 
            setActiveIndex={setActiveIndex} 
            exploded={exploded}
          />
        </Canvas>
      </div>

      <nav className="navbar">
        <div className="nav-logo">NEXUS // 3D</div>
        <div className="nav-actions">
          <button 
            className={`nav-btn ${exploded ? 'active' : ''}`}
            onClick={() => setExploded(!exploded)}
          >
            {exploded ? 'Collapse View' : 'Exploded View'}
          </button>
          <button 
            className="nav-btn primary"
            onClick={() => window.scrollTo({ top: window.innerHeight, behavior: 'smooth' })}
          >
            Explore Projects
          </button>
        </div>
      </nav>

      <main className="main-content">
        <section className="hero-section">
          <motion.div 
            className="hero-inner"
            initial={{ opacity: 0, y: 50 }}
            animate={{ opacity: loaded ? 1 : 0, y: loaded ? 0 : 50 }}
            transition={{ duration: 1, delay: 0.2 }}
          >
            <span className="badge">NEXT-GEN 3D PORTFOLIO</span>
            <h1>Architecting <br/><span className="gradient-text">Digital Realities</span></h1>
            <p>Immersive WebGL experiences, generative shaders, and high-performance spatial interfaces.</p>
            <div className="scroll-indicator">
              <span>SCROLL TO DIVE</span>
              <div className="scroll-line" />
            </div>
          </motion.div>
        </section>

        <section className="projects-section">
          <div className="section-header">
            <span className="section-number">01 // WORKS</span>
            <h2>Selected Masterpieces</h2>
          </div>
          <div className="projects-grid">
            {[
              { title: 'Neural Vision AI', desc: 'Real-time computer vision inference engine with interactive 3D latent space visualization.', tech: ['React', 'Three.js', 'PyTorch'] },
              { title: 'Quantum Engine', desc: 'High-performance WebGPU physics simulation for architectural fluid dynamics.', tech: ['WebGPU', 'TypeScript', 'GLSL'] },
              { title: 'CyberSpace UI', desc: 'Next-generation spatial design system featuring glassmorphism and haptic feedback.', tech: ['Next.js', 'Tailwind', 'Framer'] },
              { title: 'MetaVerse Nexus', desc: 'Decentralized 3D virtual world with real-time multi-user voice and spatial audio.', tech: ['WebRTC', 'Three.js', 'Node.js'] }
            ].map((proj, idx) => (
              <motion.div 
                key={idx}
                className={`project-card-ui ${activeIndex === idx ? 'active' : ''}`}
                onClick={() => setActiveIndex(idx)}
                whileHover={{ y: -8 }}
                transition={{ duration: 0.3 }}
              >
                <div className="card-top">
                  <span className="card-idx">0{idx + 1}</span>
                  <span className="card-status">LIVE SYSTEM</span>
                </div>
                <h3>{proj.title}</h3>
                <p>{proj.desc}</p>
                <div className="tech-tags">
                  {proj.tech.map((t, i) => <span key={i}>{t}</span>)}
                </div>
              </motion.div>
            ))}
          </div>
        </section>

        <section className="experience-section">
          <div className="section-header">
            <span className="section-number">02 // EXPERTISE</span>
            <h2>Core Capabilities</h2>
          </div>
          <div className="capabilities-grid">
            {[
              { title: 'Spatial Computing', desc: 'Building immersive 3D web applications with Three.js, React Three Fiber, and WebGL shaders.' },
              { title: 'Performance Optimization', desc: 'Achieving buttery-smooth 60+ FPS with advanced instancing, LODs, and asset compression.' },
              { title: 'Generative Design', desc: 'Creating algorithmic animations, particle morphing, and reactive audio-visual experiences.' },
              { title: 'Full-Stack Engineering', desc: 'Architecting robust backend services, real-time WebSockets, and secure cloud infrastructure.' }
            ].map((cap, idx) => (
              <div key={idx} className="capability-card">
                <div className="cap-icon">⚡</div>
                <h4>{cap.title}</h4>
                <p>{cap.desc}</p>
              </div>
            ))}
          </div>
        </section>

        <footer className="footer-section">
          <h2>Ready to Build Something <span className="gradient-text">Extraordinary?</span></h2>
          <a href="mailto:contact@nexus3d.io" className="cta-button">Initialize Contact</a>
          <div className="footer-bottom">
            <p>© 2026 NEXUS 3D. All rights reserved.</p>
            <div className="social-links">
              <a href="https://github.com" target="_blank" rel="noreferrer">GitHub</a>
              <a href="https://twitter.com" target="_blank" rel="noreferrer">Twitter</a>
              <a href="https://linkedin.com" target="_blank" rel="noreferrer">LinkedIn</a>
            </div>
          </div>
        </footer>
      </main>
    </div>
  );
}
