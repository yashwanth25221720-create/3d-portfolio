import { Canvas, useFrame } from "@react-three/fiber";
import { OrbitControls, Float, ContactShadows, Environment, Html } from "@react-three/drei";
import { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import * as THREE from "three";
import "./App.css";

// 3D Portfolio Item
const PortfolioItem = ({ index, title, description, position, active, onHover }) => {
  const ref = useRef();
  const [hovered, setHovered] = useState(false);

  useFrame((state) => {
    if (ref.current) {
      if (hovered) {
        ref.current.rotation.y += 0.02;
        ref.current.position.z = Math.sin(state.clock.getElapsedTime() * 2) * 2;
      }
      ref.current.position.x = THREE.MathUtils.lerp(ref.current.position.x, hovered ? 0.5 : 0, 0.1);
    }
  });

  return (
    <Float speed={2} rotation={hovered ? [0, Math.PI * 2, 0] : [0, 0, 0]}>
      <group position={position}>
        <mesh 
          ref={ref}
          onPointerOver={() => { setHovered(true); onHover(index); }}
          onPointerOut={() => { setHovered(false); }}
          rotation={hovered ? [0, 0, 0] : [0, Math.PI, 0]}
        >
          <boxGeometry args={[3, 3, 3]} />
          <meshStandardMaterial 
            color={hovered ? "#00ffaa" : "#00d4ff"} 
            metalness={0.8} 
            roughness={0.2}
            emissive={hovered ? "#00ffaa" : "#00d4ff"}
            emissiveIntensity={0.5}
          />
        </mesh>
        <ContactShadows position={[0, -1.5, 0]} opacity={0.3} scale={3} />
        <Html position={[0, 2.5, 0]} center>
          <div className="portfolio-title">
            {title}
          </div>
        </Html>
      </group>
    </Float>
  );
};

// Exploded View Item
const ExplodedItem = ({ items, activeIndex, exploded }) => {
  return (
    <group>
      {items.map((item, i) => (
        <mesh 
          key={i}
          position={exploded ? [item.position[0] * 1.5, item.position[1] * 1.5, item.position[2] * 1.5] : [0, 0, 0]}
          rotation={exploded ? [0, Math.PI * 0.25 * i, 0] : [0, 0, 0]}
        >
          <boxGeometry args={[1, 1, 1]} />
          <meshStandardMaterial color={item.color} />
        </mesh>
      ))}
    </group>
  );
};

// Blueprint Lines - Wireframe effect
const BlueprintLines = ({ active }) => {
  const lines = [];
  for (let i = 0; i < 20; i++) {
    const startX = (Math.random() - 0.5) * 20;
    const startY = (Math.random() - 0.5) * 20;
    const startZ = (Math.random() - 0.5) * 20;
    const angle = Math.random() * Math.PI * 2;
    const length = 5 + Math.random() * 10;
    
    lines.push({
      start: [startX, startY, startZ],
      end: [startX + Math.cos(angle) * length, startY + Math.sin(angle) * length, startZ]
    });
  }

  return (
    <>
      {lines.map((line, i) => (
        <line key={i}>
          <bufferGeometry>
            <bufferAttribute
              attach="attributes-position"
              count={2}
              array={new Float32Array([...line.start, ...line.end])}
              itemSize={3}
            />
          </bufferGeometry>
          <lineBasicMaterial 
            color={active ? "#00ffaa" : "#00d4ff"} 
            linewidth={2}
            transparent
            opacity={active ? 1 : 0.3}
          />
        </line>
      ))}
    </>
  );
};

// Particle Background using Three.js Points
const ParticleBackground = () => {
  const pointsRef = useRef();
  const [points, setPoints] = useState(null);

  useEffect(() => {
    const count = 2000;
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const sizes = new Float32Array(count);
    
    for (let i = 0; i < count; i++) {
      const radius = 10 + Math.random() * 30;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      
      positions[i * 3] = radius * Math.sin(phi) * Math.cos(theta);
      positions[i * 3 + 1] = radius * Math.sin(phi) * Math.sin(theta);
      positions[i * 3 + 2] = radius * Math.cos(phi);
      
      const color = new THREE.Color();
      color.setHSL(0.5 + Math.random() * 0.3, 1, 0.5);
      colors[i * 3] = color.r;
      colors[i * 3 + 1] = color.g;
      colors[i * 3 + 2] = color.b;
      
      sizes[i] = Math.random() * 2 + 0.5;
    }
    
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute("color", new THREE.BufferAttribute(colors, 3));
    geometry.setAttribute("size", new THREE.BufferAttribute(sizes, 1));
    
    const material = new THREE.PointsMaterial({
      size: 1,
      vertexColors: true,
      transparent: true,
      opacity: 0.6,
      sizeAttenuation: true
    });
    
    setPoints({ geometry, material });
  }, []);

  useFrame((state) => {
    if (pointsRef.current) {
      pointsRef.current.rotation.y += 0.0001;
      pointsRef.current.rotation.x += 0.00005;
    }
  });

  if (!points) return null;

  return (
    <points ref={pointsRef} {...points} />
  );
};

// Walkthrough Zoom Camera
const WalkThroughCamera = ({ active, onTransitionComplete }) => {
  const ref = useRef();
  const [completed, setCompleted] = useState(false);

  useFrame(({ camera }) => {
    if (active && ref.current) {
      if (!completed) {
        camera.position.lerp(new THREE.Vector3(
          10 * Math.sin(Date.now() * 0.001),
          5 * Math.cos(Date.now() * 0.0005),
          10 * Math.cos(Date.now() * 0.001)
        ), 0.01);
        
        camera.lookAt(0, 0, 0);
        
        if (Date.now() > 5000) {
          setCompleted(true);
          onTransitionComplete && onTransitionComplete();
        }
      }
    }
  });

  return null;
};

// 3D Scene
const Scene = () => {
  const [hoveredIndex, setHoveredIndex] = useState(null);
  const [exploded, setExploded] = useState(false);
  const [cameraActive, setCameraActive] = useState(false);
  const [showBlueprint, setShowBlueprint] = useState(false);
  const [showParticleMorph, setShowParticleMorph] = useState(false);
  const [completedWalkthrough, setCompletedWalkthrough] = useState(false);
  const [section, setSection] = useState("home");

  const portfolioItems = [
    { title: "3D Experience", description: "Interactive 3D portfolio" },
    { title: "Visual Effects", description: "Advanced shaders and effects" },
    { title: "Scroll Magic", description: "Smooth animations throughout" },
    { title: "Cursor Art", description: "Custom cursor interactions" }
  ];

  useEffect(() => {
    const handleScroll = () => {
      const scrollY = window.scrollY;
      const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
      const progress = scrollY / maxScroll;
      
      setExploded(progress > 0.3);
      if (progress > 0.1) setCameraActive(true);
      if (progress > 0.15) setShowBlueprint(true);
      if (progress > 0.25) setShowParticleMorph(true);
    };

    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  return (
    <Canvas camera={{ position: [0, 5, 10], fov: 50 }}>
      <color attach="background" args={["#0a0a12"]} />
      
      {/* Ambient Lighting */}
      <ambientLight intensity={0.5} />
      <directionalLight position={[10, 20, 15]} intensity={1} />
      <pointLight position={[-10, -10, -10]} intensity={0.5} color="#ff00ff" />
      
      {/* Environment */}
      <Environment preset="city" />
      
      {/* Particle Background */}
      <ParticleBackground />
      
      {/* Floating Portfolio Items */}
      {portfolioItems.map((item, i) => (
        <PortfolioItem
          key={i}
          index={i}
          title={item.title}
          description={item.description}
          position={[i * 5 - 10, 0, 0]}
          active={hoveredIndex === i}
          onHover={setHoveredIndex}
        />
      ))}
      
      {/* Exploded View Effect */}
      {exploded && (
        <ExplodedItem 
          items={portfolioItems.map(item => ({
            position: [(Math.random() - 0.5) * 4, (Math.random() - 0.5) * 4, (Math.random() - 0.5) * 4],
            color: `hsl(${Math.random() * 360}, 70%, 60%)`
          }))}
          activeIndex={hoveredIndex}
          exploded={exploded}
        />
      )}
      
      {/* Blueprint Reveal */}
      {showBlueprint && <BlueprintLines active={showBlueprint} />}
      
      {/* Walkthrough Camera */}
      <WalkThroughCamera 
        active={cameraActive}
        onTransitionComplete={() => setCompletedWalkthrough(true)}
      />
      
      {/* Controls */}
      {!completedWalkthrough && (
        <OrbitControls 
          enableZoom={true}
          enablePan={true}
          autoRotate={true}
          autoRotateSpeed={0.5}
        />
      )}
    </Canvas>
  );
};

// Smooth Loader
const SmoothLoader = ({ loaded, onLoaded }) => {
  const [progress, setProgress] = useState(0);
  const ref = useRef();

  useEffect(() => {
    if (!loaded) {
      const timer = setInterval(() => {
        setProgress(prev => {
          const newProgress = prev + 1;
          if (newProgress >= 100) {
            clearInterval(timer);
            onLoaded && onLoaded();
            return 100;
          }
          return newProgress;
        });
      }, 30);
      return () => clearInterval(timer);
    }
  }, [loaded, onLoaded]);

  return (
    <motion.div 
      className="smooth-loader"
      initial={{ opacity: 1 }}
      animate={{ opacity: loaded ? 0 : 1 }}
      ref={ref}
    >
      <div className="loader-content">
        <motion.div 
          className="loader-bar"
          initial={{ width: 0 }}
          animate={{ width: `${progress}%` }}
        />
        <div className="loader-text">{Math.floor(progress)}%</div>
      </div>
    </motion.div>
  );
};

// Dot Matrix Reveal
const DotMatrixReveal = ({ children, delay = 0 }) => {
  const [revealed, setRevealed] = useState(false);
  const ref = useRef();

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setRevealed(true);
        }
      },
      { threshold: 0.3 }
    );

    if (ref.current) {
      observer.observe(ref.current);
    }

    return () => {
      if (ref.current) {
        observer.unobserve(ref.current);
      }
    };
  }, []);

  return (
    <motion.div
      ref={ref}
      initial={{ opacity: 0 }}
      animate={{ 
        opacity: revealed ? 1 : 0,
        scale: revealed ? 1 : 0.8
      }}
      transition={{ duration: 1, delay, type: "spring" }}
    >
      {children}
    </motion.div>
  );
};

// Liquid Distortion Effect
const LiquidDistortion = ({ children }) => {
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });

  useEffect(() => {
    const handleMouseMove = (e) => {
      setMousePos({
        x: (e.clientX / window.innerWidth) * 2 - 1,
        y: -(e.clientY / window.innerHeight) * 2 + 1
      });
    };

    window.addEventListener("mousemove", handleMouseMove);
    return () => window.removeEventListener("mousemove", handleMouseMove);
  }, []);

  return (
    <motion.div
      style={{
        overflow: "hidden",
        filter: `distort(${mousePos.x * 0.1}, ${mousePos.y * 0.1})`
      }}
    >
      {children}
    </motion.div>
  );
};

// Cursor Effects
const CursorEffects = () => {
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });
  const [hovering, setHovering] = useState(false);

  useEffect(() => {
    const handleMouseMove = (e) => {
      setMousePos({ x: e.clientX, y: e.clientY });
    };

    window.addEventListener("mousemove", handleMouseMove);
    return () => window.removeEventListener("mousemove", handleMouseMove);
  }, []);

  return (
    <>
      <div className="cursor-dot" style={{ left: mousePos.x - 5, top: mousePos.y - 5 }} />
      <div 
        className="cursor-ring" 
        style={{ 
          left: mousePos.x - 20, 
          top: mousePos.y - 20,
          transform: hovering ? "scale(3)" : "scale(1)",
          backgroundColor: hovering ? "#00ffaa" : "#00d4ff"
        }} 
      />
      <style>{`
        .cursor-dot {
          position: fixed;
          width: 10px;
          height: 10px;
          background: #fff;
          border-radius: 50%;
          pointer-events: none;
          z-index: 9999;
          transition: transform 0.3s cubic-bezier(0.175, 0.885, 0.32, 1.275);
        }
        .cursor-ring {
          position: fixed;
          width: 40px;
          height: 40px;
          border: 2px solid #00d4ff;
          border-radius: 50%;
          pointer-events: none;
          z-index: 9998;
          transition: all 0.3s ease;
        }
      `}</style>
    </>
  );
};

// Parallax Section
const ParallaxSection = ({ children, speed = 0.5, className }) => {
  const ref = useRef();
  const [y, setY] = useState(0);

  useEffect(() => {
    const handleScroll = () => {
      setY(window.scrollY * speed);
    };

    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, [speed]);

  return (
    <motion.div
      ref={ref}
      className={className}
      style={{ transform: `translateY(${y}px)` }}
    >
      {children}
    </motion.div>
  );
};

// Page Road - Infinite Scrolling Road
const PageRoad = () => {
  const roadRef = useRef();
  const [scrollProgress, setScrollProgress] = useState(0);

  useEffect(() => {
    const handleScroll = () => {
      setScrollProgress(window.scrollY / (document.documentElement.scrollHeight - window.innerHeight));
    };

    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  return (
    <div className="page-road">
      <div className="road-overlay" style={{ opacity: scrollProgress }} />
      <style>{`
        .page-road {
          position: fixed;
          top: 0;
          left: 0;
          width: 100%;
          height: 100%;
          pointer-events: none;
          z-index: 100;
        }
        .road-overlay {
          position: absolute;
          top: 50%;
          left: 50%;
          width: 200%;
          height: 200%;
          background: radial-gradient(circle, transparent 20%, rgba(0, 212, 255, 0.1) 50%);
          transform: translate(-50%, -50%) rotate(${scrollProgress * 360}deg);
        }
      `}</style>
    </div>
  );
};

// Record Wall Effect
const RecordWall = () => {
  const records = Array.from({ length: 50 }, (_, i) => ({
    id: i,
    x: Math.random() * window.innerWidth,
    y: Math.random() * window.innerHeight,
    size: 20 + Math.random() * 30,
    rotation: Math.random() * 360
  }));

  return (
    <div className="record-wall">
      {records.map(record => (
        <motion.div
          key={record.id}
          className="record"
          style={{
            position: "fixed",
            left: record.x,
            top: record.y,
            width: record.size,
            height: record.size / 1.5,
            background: `conic-gradient(from ${record.rotation}deg, #00d4ff, #00ffaa, #ff00ff, #00d4ff)`,
            borderRadius: "50%",
            opacity: 0.3,
            pointerEvents: "none"
          }}
          animate={{
            y: [record.y, record.y - 100, record.y],
            x: [record.x, record.x + 50, record.x],
            rotation: [record.rotation, record.rotation + 360]
          }}
          transition={{
            duration: 5 + Math.random() * 5,
            repeat: Infinity,
            ease: "linear"
          }}
        />
      ))}
    </div>
  );
};

// Main App Component
function App() {
  const [loaded, setLoaded] = useState(false);
  const [showApp, setShowApp] = useState(false);
  const [activeSection, setActiveSection] = useState("home");

  useEffect(() => {
    // Preload assets
    const preload = () => {
      const img = new Image();
      img.src = "data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMTAwIiBoZWlnaHQ9IjEwMCI+PGNpcmNsZSBjeD0iNTAiIGN5PSI1MCIgcj0iNDAiIGZpbGw9Im5vbmUiIHN0cm9rZT0iIzAwZDRmZiIgc3Ryb2tlLXdpZHRoPSIyIi8+PC9zdmc+";
      img.onload = () => setLoaded(true);
    };
    preload();
  }, []);

  useEffect(() => {
    if (loaded) {
      setTimeout(() => {
        setShowApp(true);
      }, 500);
    }
  }, [loaded]);

  return (
    <div className="app">
      <SmoothLoader loaded={loaded} onLoaded={() => setLoaded(true)} />
      
      <AnimatePresence>
        {showApp && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="app-content"
          >
            <CursorEffects />
            <PageRoad />
            <RecordWall />
            
            <div className="hero-section">
              <h1 className="hero-title">3D Portfolio Experience</h1>
              <p className="hero-subtitle">Advanced 3D visuals with scroll animations</p>
            </div>
            
            <motion.div className="canvas-container">
              <Scene />
            </motion.div>

            <section className="sections">
              <DotMatrixReveal delay={0.1}>
                <ParallaxSection speed={0.3}>
                  <div className="section">
                    <h2>Particle Scatter</h2>
                    <p>Interactive particle systems that react to cursor movement</p>
                  </div>
                </ParallaxSection>
              </DotMatrixReveal>

              <DotMatrixReveal delay={0.2}>
                <ParallaxSection speed={0.5}>
                  <div className="section">
                    <h2>Blue Print Reveal</h2>
                    <p>Wireframe lines that reveal the structure of 3D objects</p>
                  </div>
                </ParallaxSection>
              </DotMatrixReveal>

              <DotMatrixReveal delay={0.3}>
                <ParallaxSection speed={0.7}>
                  <div className="section">
                    <h2>Exploded View</h2>
                    <p>Components separate on scroll with 3D transformations</p>
                  </div>
                </ParallaxSection>
              </DotMatrixReveal>

              <DotMatrixReveal delay={0.4}>
                <ParallaxSection speed={0.9}>
                  <div className="section">
                    <h2>Page Road</h2>
                    <p>Animated radial gradient overlay following scroll progress</p>
                  </div>
                </ParallaxSection>
              </DotMatrixReveal>

              <DotMatrixReveal delay={0.5}>
                <ParallaxSection speed={0.4}>
                  <div className="section">
                    <h2>Flavor Spin</h2>
                    <p>Objects that spin with color transitions on hover</p>
                  </div>
                </ParallaxSection>
              </DotMatrixReveal>

              <DotMatrixReveal delay={0.6}>
                <ParallaxSection speed={0.6}>
                  <div className="section">
                    <h2>Letter Portal</h2>
                    <p>Individual letters that create portals with 3D effects</p>
                  </div>
                </ParallaxSection>
              </DotMatrixReveal>

              <DotMatrixReveal delay={0.7}>
                <ParallaxSection speed={0.8}>
                  <div className="section">
                    <h2>Hover Effects</h2>
                    <p>3D hover interactions with rotation and scaling</p>
                  </div>
                </ParallaxSection>
              </DotMatrixReveal>

              <DotMatrixReveal delay={0.8}>
                <ParallaxSection speed={0.2}>
                  <div className="section">
                    <h2>Smooth Loader</h2>
                    <p>Progress-based loader with smooth animations</p>
                  </div>
                </ParallaxSection>
              </DotMatrixReveal>

              <DotMatrixReveal delay={0.9}>
                <ParallaxSection speed={0.5}>
                  <div className="section">
                    <h2>3D Motion</h2>
                    <p>Floating 3D objects with complex animations</p>
                  </div>
                </ParallaxSection>
              </DotMatrixReveal>

              <DotMatrixReveal delay={1.0}>
                <ParallaxSection speed={0.3}>
                  <div className="section">
                    <h2>Entrance Reveal</h2>
                    <p>Staggered reveal with spring animations</p>
                  </div>
                </ParallaxSection>
              </DotMatrixReveal>

              <DotMatrixReveal delay={1.1}>
                <ParallaxSection speed={0.7}>
                  <div className="section">
                    <h2>Micro Interaction</h2>
                    <p>Subtle interactions for every clickable element</p>
                  </div>
                </ParallaxSection>
              </DotMatrixReveal>

              <DotMatrixReveal delay={1.2}>
                <ParallaxSection speed={0.4}>
                  <div className="section">
                    <h2>Parallax Effect</h2>
                    <p>Multiple layers moving at different speeds</p>
                  </div>
                </ParallaxSection>
              </DotMatrixReveal>

              <DotMatrixReveal delay={1.3}>
                <ParallaxSection speed={0.6}>
                  <div className="section">
                    <h2>Dot Matrix Reveal</h2>
                    <p>Grid-based reveal animation on scroll</p>
                  </div>
                </ParallaxSection>
              </DotMatrixReveal>

              <DotMatrixReveal delay={1.4}>
                <ParallaxSection speed={0.2}>
                  <div className="section">
                    <h2>Liquid Distortion</h2>
                    <p>Mouse-controlled distortion effects</p>
                  </div>
                </ParallaxSection>
              </DotMatrixReveal>

              <DotMatrixReveal delay={1.5}>
                <ParallaxSection speed={0.8}>
                  <div className="section">
                    <h2>Particle Morph</h2>
                    <p>Particles morphing into different shapes</p>
                  </div>
                </ParallaxSection>
              </DotMatrixReveal>

              <DotMatrixReveal delay={1.6}>
                <ParallaxSection speed={0.5}>
                  <div className="section">
                    <h2>Record Wall</h2>
                    <p>Animated records playing in the background</p>
                  </div>
                </ParallaxSection>
              </DotMatrixReveal>

              <DotMatrixReveal delay={1.7}>
                <ParallaxSection speed={0.3}>
                  <div className="section">
                    <h2>Walkthrough Zoom</h2>
                    <p>Camera that zooms through the scene</p>
                  </div>
                </ParallaxSection>
              </DotMatrixReveal>
            </section>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default App;
