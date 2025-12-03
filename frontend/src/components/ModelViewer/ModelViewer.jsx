import React, { useRef, Suspense, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { OrbitControls, useGLTF } from "@react-three/drei";
import { ErrorBoundary } from "react-error-boundary";
import * as THREE from 'three';
import ModelEditor from '../ModelEditor/ModelEditor';
import './ModelViewer.css';

// Error fallback component
function ModelError({ error, resetErrorBoundary }) {
  return (
    <div className="model-error">
      <h3>Failed to load 3D model</h3>
      <p>There was an issue loading the 3D model. This might be due to:</p>
      <ul>
        <li>Network connectivity issues</li>
        <li>Invalid model file</li>
        <li>CORS restrictions</li>
      </ul>
      <button className="btn btn-secondary btn-sm" onClick={resetErrorBoundary}>
        Try Again
      </button>
    </div>
  );
}

// Component to load and display the GLB model
function Model({ modelUrl }) {
  const modelRef = useRef();
  
  try {
    const { scene } = useGLTF(modelUrl);
    
    // Clone the scene to avoid modifying the cached version
    const clonedScene = scene.clone();
    
    // Calculate bounding box for proper scaling
    React.useEffect(() => {
      if (modelRef.current) {
        const box = new THREE.Box3().setFromObject(modelRef.current);
        const size = box.getSize(new THREE.Vector3());
        const maxDim = Math.max(size.x, size.y, size.z);
        
        // Scale model to fit nicely in view (target size of 2 units)
        if (maxDim > 0) {
          const scale = 2 / maxDim;
          modelRef.current.scale.setScalar(scale);
        }
        
        // Center the model
        const center = box.getCenter(new THREE.Vector3());
        modelRef.current.position.sub(center.multiplyScalar(modelRef.current.scale.x));
      }
    }, []);
    
    // Ensure materials are properly set up
    clonedScene.traverse((child) => {
      if (child.isMesh) {
        // Ensure the material receives shadows and lighting properly
        child.castShadow = true;
        child.receiveShadow = true;
        
        // Handle different material types
        if (child.material) {
          // Handle array of materials
          const materials = Array.isArray(child.material) ? child.material : [child.material];
          
          materials.forEach(material => {
            // If material is too dark, enhance it
            if (material.color && material.color.r < 0.1 && material.color.g < 0.1 && material.color.b < 0.1) {
              // If material is very dark, lighten it
              material.color.setRGB(0.4, 0.4, 0.4);
            }
            
            // Ensure proper material properties for lighting
            if (material.isMeshStandardMaterial || material.isMeshPhysicalMaterial) {
              // Adjust metalness and roughness for better visibility
              if (material.metalness > 0.8) material.metalness = 0.6;
              if (material.roughness < 0.1) material.roughness = 0.3;
            }
            
            // Ensure material responds to lighting
            material.needsUpdate = true;
          });
        }
      }
    });
    
    return <primitive ref={modelRef} object={clonedScene} />;
  } catch (error) {
    console.error("Error loading GLB model:", error);
    throw error;
  }
}

// A simple spinning box component to act as our placeholder
function SpinningBox() {
  const meshRef = useRef();
  
  useFrame((state, delta) => {
    if (meshRef.current) {
      meshRef.current.rotation.y += delta * 0.5;
      meshRef.current.rotation.x += delta * 0.2;
    }
  });
  
  return (
    <mesh ref={meshRef} scale={1.5}>
      <boxGeometry args={[1, 1, 1]} />
      <meshStandardMaterial color={"#6a48d8"} wireframe />
    </mesh>
  );
}

// Loading placeholder component
function LoadingPlaceholder() {
  return (
    <div className="loading-placeholder">
      <div className="spinner"></div>
      <p>Loading 3D model...</p>
    </div>
  );
}

const ModelViewer = ({ modelUrl, isLoading, status }) => {
  const [theme, setTheme] = useState('dark');
  const [isEditMode, setIsEditMode] = useState(false);

  // Listen for theme changes
  React.useEffect(() => {
    const updateTheme = () => {
      const currentTheme = document.documentElement.getAttribute('data-theme') || 'dark';
      setTheme(currentTheme);
    };

    updateTheme();
    
    // Listen for theme changes
    const observer = new MutationObserver(updateTheme);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-theme']
    });

    return () => observer.disconnect();
  }, []);

  // Theme-based canvas colors
  const canvasColors = {
    light: {
      background: '#f8f9fa',
      fog: '#e9ecef'
    },
    dark: {
      background: '#1a1a1a',
      fog: '#2a2a2a'
    }
  };

  const currentColors = canvasColors[theme];

  // Toggle between viewer and editor modes
  if (isEditMode && modelUrl) {
    return (
      <div className="model-viewer">
        <div className="viewer-mode-toggle">
          <button 
            className="mode-toggle-btn"
            onClick={() => setIsEditMode(false)}
            title="Switch to View Mode"
          >
            👁️ View Mode
          </button>
          <span className="mode-indicator">🛠️ Edit Mode</span>
        </div>
        <ModelEditor 
          modelUrl={modelUrl}
          isLoading={isLoading}
          status={status}
        />
      </div>
    );
  }

  return (
    <div className="model-viewer">
      <div className="viewer-mode-toggle">
        <span className="mode-indicator">👁️ View Mode</span>
        {modelUrl && (
          <button 
            className="mode-toggle-btn"
            onClick={() => setIsEditMode(true)}
            title="Switch to Edit Mode"
          >
            🛠️ Edit Mode
          </button>
        )}
      </div>
      
      <div className="model-container">
        <ErrorBoundary
          FallbackComponent={ModelError}
          onReset={() => window.location.reload()}
        >
          <Canvas 
            camera={{ position: [0, 0, 2.5], fov: 75 }}
            style={{ background: currentColors.background }}
          >
            <color attach="background" args={[currentColors.background]} />
            <fog attach="fog" args={[currentColors.fog, 5, 15]} />
            
            <Suspense fallback={<SpinningBox />}>
              {/* Enhanced lighting setup for better model visibility */}
              <ambientLight intensity={theme === 'light' ? 0.6 : 0.4} />
              
              {/* Main directional light from top-front */}
              <directionalLight 
                position={[5, 10, 5]} 
                intensity={theme === 'light' ? 1.0 : 1.2}
                castShadow
                shadow-mapSize-width={1024}
                shadow-mapSize-height={1024}
              />
              
              {/* Fill lights for even illumination */}
              <pointLight position={[10, 5, 10]} intensity={theme === 'light' ? 0.8 : 1.0} />
              <pointLight position={[-10, 5, -10]} intensity={theme === 'light' ? 0.6 : 0.8} />
              <pointLight position={[0, -5, 5]} intensity={theme === 'light' ? 0.4 : 0.6} />
              
              {/* Rim light for definition */}
              <spotLight 
                position={[-5, 5, -5]} 
                intensity={theme === 'light' ? 0.5 : 0.7}
                angle={Math.PI / 4}
                penumbra={0.5}
              />

              {modelUrl ? <Model modelUrl={modelUrl} /> : <SpinningBox />}

              <OrbitControls 
                autoRotate={!modelUrl} 
                enablePan={true}
                enableZoom={true}
                enableRotate={true}
                autoRotateSpeed={1.5}
                maxDistance={10}
                minDistance={1}
              />
            </Suspense>
          </Canvas>
        </ErrorBoundary>
      </div>
    </div>
  );
};

export default ModelViewer;
