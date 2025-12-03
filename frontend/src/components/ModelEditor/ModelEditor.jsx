import React, { useState, useRef, useEffect } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { 
  OrbitControls, 
  useGLTF, 
  TransformControls, 
  Grid, 
  Box, 
  Sphere, 
  Cylinder,
  Cone,
  Torus,
  Text,
  Html
} from '@react-three/drei';
import { ErrorBoundary } from 'react-error-boundary';
import * as THREE from 'three';
import CADTools from './CADTools';
import CADTutorial from './CADTutorial';
import './ModelEditor.css';
import './CADTools.css';

// Transform Controls Component
function TransformControlsComponent({ mode, selectedObject, onObjectChange }) {
  const { camera, gl, scene } = useThree();
  const transformRef = useRef();

  useEffect(() => {
    if (transformRef.current && selectedObject) {
      transformRef.current.attach(selectedObject);
    }
  }, [selectedObject]);

  return selectedObject ? (
    <TransformControls
      ref={transformRef}
      object={selectedObject}
      mode={mode}
      onObjectChange={onObjectChange}
    />
  ) : null;
}

// Model Component with Selection
function EditableModel({ modelUrl, onObjectSelect, selectedObject, materials }) {
  const { scene } = useGLTF(modelUrl);
  const modelRef = useRef();

  // Apply materials
  useEffect(() => {
    if (modelRef.current && materials) {
      modelRef.current.traverse((child) => {
        if (child.isMesh) {
          if (materials.color) {
            child.material.color = new THREE.Color(materials.color);
          }
          if (materials.metalness !== undefined) {
            child.material.metalness = materials.metalness;
          }
          if (materials.roughness !== undefined) {
            child.material.roughness = materials.roughness;
          }
          if (materials.opacity !== undefined) {
            child.material.opacity = materials.opacity;
            child.material.transparent = materials.opacity < 1;
          }
        }
      });
    }
  }, [materials]);

  const handleClick = (event) => {
    event.stopPropagation();
    onObjectSelect(event.object);
  };

  return (
    <primitive 
      ref={modelRef}
      object={scene} 
      onClick={handleClick}
      scale={[1, 1, 1]}
    />
  );
}

// Measurement Tool Component
function MeasurementTool({ points, onAddPoint, isActive }) {
  const [measurements, setMeasurements] = useState([]);

  const calculateDistance = (point1, point2) => {
    return Math.sqrt(
      Math.pow(point2.x - point1.x, 2) +
      Math.pow(point2.y - point1.y, 2) +
      Math.pow(point2.z - point1.z, 2)
    ).toFixed(3);
  };

  useEffect(() => {
    if (points.length >= 2) {
      const newMeasurements = [];
      for (let i = 0; i < points.length - 1; i++) {
        const distance = calculateDistance(points[i], points[i + 1]);
        const midPoint = {
          x: (points[i].x + points[i + 1].x) / 2,
          y: (points[i].y + points[i + 1].y) / 2,
          z: (points[i].z + points[i + 1].z) / 2,
        };
        newMeasurements.push({ distance, midPoint, id: i });
      }
      setMeasurements(newMeasurements);
    }
  }, [points]);

  return (
    <>
      {/* Measurement Points */}
      {points.map((point, index) => (
        <Sphere key={index} position={[point.x, point.y, point.z]} args={[0.02]}>
          <meshBasicMaterial color="red" />
        </Sphere>
      ))}
      
      {/* Measurement Lines */}
      {points.length >= 2 && points.map((point, index) => {
        if (index === points.length - 1) return null;
        const nextPoint = points[index + 1];
        const direction = new THREE.Vector3(
          nextPoint.x - point.x,
          nextPoint.y - point.y,
          nextPoint.z - point.z
        );
        const distance = direction.length();
        const midPoint = new THREE.Vector3(
          (point.x + nextPoint.x) / 2,
          (point.y + nextPoint.y) / 2,
          (point.z + nextPoint.z) / 2
        );

        return (
          <group key={`line-${index}`}>
            <Box
              position={midPoint}
              args={[distance, 0.005, 0.005]}
              lookAt={nextPoint}
            >
              <meshBasicMaterial color="yellow" />
            </Box>
            <Html position={[midPoint.x, midPoint.y + 0.1, midPoint.z]}>
              <div className="measurement-label">
                {distance.toFixed(3)} units
              </div>
            </Html>
          </group>
        );
      })}
    </>
  );
}

// Error Fallback Component
function ModelEditorError({ error, resetErrorBoundary }) {
  return (
    <div className="model-editor-error">
      <h3>3D Editor Error</h3>
      <p>There was an issue with the 3D model editor:</p>
      <code>{error.message}</code>
      <button className="btn btn-secondary btn-sm" onClick={resetErrorBoundary}>
        Reset Editor
      </button>
    </div>
  );
}

const ModelEditor = ({ modelUrl, isLoading, status }) => {
  // Editor State
  const [editMode, setEditMode] = useState('view'); // view, transform, measure, annotate
  const [transformMode, setTransformMode] = useState('translate'); // translate, rotate, scale
  const [selectedObject, setSelectedObject] = useState(null);
  const [showGrid, setShowGrid] = useState(true);
  const [showAxes, setShowAxes] = useState(true);
  
  // Measurement State
  const [measurementPoints, setMeasurementPoints] = useState([]);
  const [isMeasuring, setIsMeasuring] = useState(false);
  
  // Material Properties
  const [materials, setMaterials] = useState({
    color: '#888888',
    metalness: 0.5,
    roughness: 0.5,
    opacity: 1.0
  });
  
  // Annotation State
  const [annotations, setAnnotations] = useState([]);
  
  // Advanced CAD Features
  const [primitiveShapes, setPrimitiveShapes] = useState([]);
  const [layers, setLayers] = useState([
    { id: 1, name: 'Default', visible: true, color: '#888888' }
  ]);
  const [snapEnabled, setSnapEnabled] = useState(false);
  const [crossSection, setCrossSection] = useState(null);
  const [animation, setAnimation] = useState({ enabled: false, type: 'rotate', speed: 1 });
  const [lighting, setLighting] = useState({
    ambient: 0.5,
    directional: 1.0,
    point: 0.8,
    spot: 0.3
  });
  const [history, setHistory] = useState([]);
  const [historyIndex, setHistoryIndex] = useState(-1);
  const [showTutorial, setShowTutorial] = useState(false);
  
  // Theme detection
  const [theme, setTheme] = useState('dark');

  useEffect(() => {
    const updateTheme = () => {
      const currentTheme = document.documentElement.getAttribute('data-theme') || 'dark';
      setTheme(currentTheme);
    };
    updateTheme();
    
    const observer = new MutationObserver(updateTheme);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-theme']
    });
    return () => observer.disconnect();
  }, []);

  // Canvas colors based on theme
  const canvasColors = {
    light: { background: '#f8f9fa', fog: '#e9ecef' },
    dark: { background: '#1a1a1a', fog: '#2a2a2a' }
  };

  const currentColors = canvasColors[theme];

  // Handle canvas click for measurements
  const handleCanvasClick = (event) => {
    if (editMode === 'measure' && isMeasuring) {
      const point = event.point;
      setMeasurementPoints(prev => [...prev, point]);
    }
  };

  // Clear measurements
  const clearMeasurements = () => {
    setMeasurementPoints([]);
  };

  // Handle object transformation
  const handleObjectChange = () => {
    // Object transformation callback
    console.log('Object transformed');
  };

  // Add annotation
  const addAnnotation = (position, text) => {
    const newAnnotation = {
      id: Date.now(),
      position,
      text,
      timestamp: new Date().toLocaleString()
    };
    setAnnotations(prev => [...prev, newAnnotation]);
  };

  // Advanced CAD Handlers
  const addPrimitiveShape = (shapeType) => {
    const newShape = {
      id: Date.now(),
      type: shapeType,
      position: [0, 0, 0],
      rotation: [0, 0, 0],
      scale: [1, 1, 1],
      layerId: layers[0].id
    };
    setPrimitiveShapes(prev => [...prev, newShape]);
    
    // Add to history
    addToHistory('Add ' + shapeType);
  };

  const addToHistory = (action) => {
    const newHistory = history.slice(0, historyIndex + 1);
    newHistory.push({
      action,
      timestamp: Date.now(),
      state: {
        primitiveShapes: [...primitiveShapes],
        materials: { ...materials },
        annotations: [...annotations]
      }
    });
    setHistory(newHistory);
    setHistoryIndex(newHistory.length - 1);
  };

  const handleUndo = () => {
    if (historyIndex > 0) {
      const prevState = history[historyIndex - 1].state;
      setPrimitiveShapes(prevState.primitiveShapes);
      setMaterials(prevState.materials);
      setAnnotations(prevState.annotations);
      setHistoryIndex(historyIndex - 1);
    }
  };

  const handleRedo = () => {
    if (historyIndex < history.length - 1) {
      const nextState = history[historyIndex + 1].state;
      setPrimitiveShapes(nextState.primitiveShapes);
      setMaterials(nextState.materials);
      setAnnotations(nextState.annotations);
      setHistoryIndex(historyIndex + 1);
    }
  };

  const clearHistory = () => {
    setHistory([]);
    setHistoryIndex(-1);
  };

  const handleLayerToggle = (layerId) => {
    setLayers(prev => prev.map(layer => 
      layer.id === layerId ? { ...layer, visible: !layer.visible } : layer
    ));
  };

  const handleLayerAdd = (name) => {
    const newLayer = {
      id: Date.now(),
      name,
      visible: true,
      color: `#${Math.floor(Math.random()*16777215).toString(16)}`
    };
    setLayers(prev => [...prev, newLayer]);
  };

  const handleLayerDelete = (layerId) => {
    if (layers.length > 1) {
      setLayers(prev => prev.filter(layer => layer.id !== layerId));
    }
  };

  const handleCrossSectionChange = (planeName, normal) => {
    setCrossSection({ plane: planeName, normal });
  };

  const handleAnimationChange = (animConfig) => {
    setAnimation(animConfig);
  };

  const handleLightingChange = (lightType, value) => {
    setLighting(prev => ({ ...prev, [lightType]: value }));
  };

  // Export model data
  const exportModel = (format = 'json') => {
    const exportData = {
      format,
      materials,
      annotations,
      measurements: measurementPoints,
      primitiveShapes,
      layers,
      lighting,
      timestamp: new Date().toISOString()
    };
    
    const dataStr = JSON.stringify(exportData, null, 2);
    const dataBlob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(dataBlob);
    
    const link = document.createElement('a');
    link.href = url;
    link.download = `model-export.${format}`;
    link.click();
    
    URL.revokeObjectURL(url);
  };

  return (
    <div className="model-editor">
      {/* Editor Toolbar */}
      <div className="editor-toolbar">
        <div className="toolbar-section">
          <h4>Mode</h4>
          <div className="tool-group">
            <button 
              className={`tool-btn ${editMode === 'view' ? 'active' : ''}`}
              onClick={() => setEditMode('view')}
              title="View Mode"
            >
              👁️ View
            </button>
            <button 
              className={`tool-btn ${editMode === 'transform' ? 'active' : ''}`}
              onClick={() => setEditMode('transform')}
              title="Transform Mode"
            >
              🔄 Transform
            </button>
            <button 
              className={`tool-btn ${editMode === 'measure' ? 'active' : ''}`}
              onClick={() => setEditMode('measure')}
              title="Measure Mode"
            >
              📏 Measure
            </button>
          </div>
        </div>

        {editMode === 'transform' && (
          <div className="toolbar-section">
            <h4>Transform</h4>
            <div className="tool-group">
              <button 
                className={`tool-btn ${transformMode === 'translate' ? 'active' : ''}`}
                onClick={() => setTransformMode('translate')}
                title="Move"
              >
                ↔️ Move
              </button>
              <button 
                className={`tool-btn ${transformMode === 'rotate' ? 'active' : ''}`}
                onClick={() => setTransformMode('rotate')}
                title="Rotate"
              >
                🔄 Rotate
              </button>
              <button 
                className={`tool-btn ${transformMode === 'scale' ? 'active' : ''}`}
                onClick={() => setTransformMode('scale')}
                title="Scale"
              >
                📏 Scale
              </button>
            </div>
          </div>
        )}

        <div className="toolbar-section">
          <h4>Display</h4>
          <div className="tool-group">
            <button 
              className={`tool-btn ${showGrid ? 'active' : ''}`}
              onClick={() => setShowGrid(!showGrid)}
              title="Toggle Grid"
            >
              ⊞ Grid
            </button>
            <button 
              className={`tool-btn ${showAxes ? 'active' : ''}`}
              onClick={() => setShowAxes(!showAxes)}
              title="Toggle Axes"
            >
              ⚡ Axes
            </button>
            <button 
              className={`tool-btn ${snapEnabled ? 'active' : ''}`}
              onClick={() => setSnapEnabled(!snapEnabled)}
              title="Toggle Snap"
            >
              🧲 Snap
            </button>
          </div>
        </div>

        <div className="toolbar-section">
          <h4>Tools</h4>
          <div className="tool-group">
            <button 
              className="tool-btn"
              onClick={clearMeasurements}
              title="Clear Measurements"
            >
              🗑️ Clear
            </button>
            <button 
              className="tool-btn"
              onClick={exportModel}
              title="Export Data"
            >
              💾 Export
            </button>
            <button 
              className="tool-btn"
              onClick={() => setShowTutorial(true)}
              title="Help & Tutorial"
            >
              ❓ Help
            </button>
          </div>
        </div>
      </div>

      {/* 3D Viewport */}
      <div className="editor-viewport">
        <ErrorBoundary
          FallbackComponent={ModelEditorError}
          onReset={() => window.location.reload()}
        >
          <Canvas 
            camera={{ position: [0, 0, 5], fov: 75 }}
            style={{ background: currentColors.background }}
            onClick={handleCanvasClick}
            shadows
          >
            <color attach="background" args={[currentColors.background]} />
            <fog attach="fog" args={[currentColors.fog, 5, 15]} />
            
            {/* Dynamic Lighting */}
            <ambientLight intensity={lighting.ambient} />
            <directionalLight 
              position={[10, 10, 5]} 
              intensity={lighting.directional}
              castShadow
            />
            <pointLight 
              position={[10, 10, 10]} 
              intensity={lighting.point}
              castShadow
            />
            <spotLight 
              position={[0, 10, 0]} 
              intensity={lighting.spot}
              angle={0.3}
              penumbra={0.1}
              castShadow
            />

            {/* Grid */}
            {showGrid && (
              <Grid 
                args={[20, 20]} 
                cellSize={1} 
                cellThickness={0.5} 
                cellColor="#6f6f6f" 
                sectionSize={5} 
                sectionThickness={1} 
                sectionColor="#9d4edd" 
              />
            )}

            {/* Axes Helper */}
            {showAxes && <axesHelper args={[2]} />}

            {/* Snap Grid */}
            <CADTools.SnapGrid enabled={snapEnabled} />

            {/* Primitive Shapes */}
            {primitiveShapes.map((shape) => {
              const ShapeComponent = {
                box: Box,
                sphere: Sphere,
                cylinder: Cylinder,
                cone: Cone,
                torus: Torus
              }[shape.type] || Box;

              const layer = layers.find(l => l.id === shape.layerId);
              if (!layer?.visible) return null;

              return (
                <ShapeComponent
                  key={shape.id}
                  position={shape.position}
                  rotation={shape.rotation}
                  scale={shape.scale}
                  castShadow
                  receiveShadow
                  onClick={(e) => {
                    e.stopPropagation();
                    setSelectedObject(e.object);
                  }}
                >
                  <meshStandardMaterial 
                    color={layer?.color || materials.color}
                    metalness={materials.metalness}
                    roughness={materials.roughness}
                    opacity={materials.opacity}
                    transparent={materials.opacity < 1}
                  />
                </ShapeComponent>
              );
            })}

            {/* Model */}
            {modelUrl && (
              <EditableModel 
                modelUrl={modelUrl}
                onObjectSelect={setSelectedObject}
                selectedObject={selectedObject}
                materials={materials}
              />
            )}

            {/* Transform Controls */}
            {editMode === 'transform' && (
              <TransformControlsComponent
                mode={transformMode}
                selectedObject={selectedObject}
                onObjectChange={handleObjectChange}
              />
            )}

            {/* Measurement Tool */}
            {editMode === 'measure' && (
              <MeasurementTool
                points={measurementPoints}
                isActive={isMeasuring}
              />
            )}

            {/* Annotations */}
            {annotations.map((annotation) => (
              <Html key={annotation.id} position={annotation.position}>
                <div className="annotation">
                  <div className="annotation-text">{annotation.text}</div>
                  <div className="annotation-time">{annotation.timestamp}</div>
                </div>
              </Html>
            ))}

            <OrbitControls 
              enablePan={editMode === 'view'}
              enableRotate={editMode === 'view'}
              enableZoom={true}
              maxDistance={10}
              minDistance={1}
            />
            
            {/* Enable shadows */}
            <mesh receiveShadow position={[0, -2, 0]} rotation={[-Math.PI / 2, 0, 0]}>
              <planeGeometry args={[20, 20]} />
              <shadowMaterial opacity={0.3} />
            </mesh>
          </Canvas>
        </ErrorBoundary>
      </div>

      {/* Properties Panel */}
      <div className="properties-panel">
        <h4>CAD Tools</h4>
        
        {/* Primitive Shapes */}
        <CADTools.PrimitiveShapes 
          onAddShape={addPrimitiveShape}
          selectedTool={editMode}
        />

        {/* History Controls */}
        <CADTools.HistoryControls
          history={history}
          currentIndex={historyIndex}
          onUndo={handleUndo}
          onRedo={handleRedo}
          onClearHistory={clearHistory}
        />

        {/* Layer Manager */}
        <CADTools.LayerManager
          layers={layers}
          onLayerToggle={handleLayerToggle}
          onLayerAdd={handleLayerAdd}
          onLayerDelete={handleLayerDelete}
        />

        {/* Material Properties */}
        <div className="property-group">
          <h5>Material</h5>
          <div className="property-item">
            <label>Color:</label>
            <input 
              type="color" 
              value={materials.color}
              onChange={(e) => setMaterials(prev => ({ ...prev, color: e.target.value }))}
            />
          </div>
          <div className="property-item">
            <label>Metalness:</label>
            <input 
              type="range" 
              min="0" 
              max="1" 
              step="0.1"
              value={materials.metalness}
              onChange={(e) => setMaterials(prev => ({ ...prev, metalness: parseFloat(e.target.value) }))}
            />
            <span>{materials.metalness}</span>
          </div>
          <div className="property-item">
            <label>Roughness:</label>
            <input 
              type="range" 
              min="0" 
              max="1" 
              step="0.1"
              value={materials.roughness}
              onChange={(e) => setMaterials(prev => ({ ...prev, roughness: parseFloat(e.target.value) }))}
            />
            <span>{materials.roughness}</span>
          </div>
          <div className="property-item">
            <label>Opacity:</label>
            <input 
              type="range" 
              min="0" 
              max="1" 
              step="0.1"
              value={materials.opacity}
              onChange={(e) => setMaterials(prev => ({ ...prev, opacity: parseFloat(e.target.value) }))}
            />
            <span>{materials.opacity}</span>
          </div>
        </div>

        {/* Lighting Controls */}
        <CADTools.LightingControls
          lighting={lighting}
          onLightingChange={handleLightingChange}
        />

        {/* Animation Controls */}
        <CADTools.AnimationControls
          object={selectedObject}
          onAnimationChange={handleAnimationChange}
        />

        {/* Cross Section Tool */}
        <CADTools.CrossSectionTool
          object={selectedObject}
          plane={crossSection?.plane}
          onPlaneChange={handleCrossSectionChange}
        />

        {/* Dimension Display */}
        {selectedObject && (
          <CADTools.DimensionDisplay object={selectedObject} />
        )}

        {/* Export Options */}
        <CADTools.ExportOptions onExport={exportModel} />

        {/* Measurement Info */}
        {measurementPoints.length > 0 && (
          <div className="property-group">
            <h5>Measurements</h5>
            <div className="measurement-info">
              <p>Points: {measurementPoints.length}</p>
              {measurementPoints.length >= 2 && (
                <p>Total Distance: {
                  measurementPoints.reduce((total, point, index) => {
                    if (index === 0) return 0;
                    const prev = measurementPoints[index - 1];
                    const distance = Math.sqrt(
                      Math.pow(point.x - prev.x, 2) +
                      Math.pow(point.y - prev.y, 2) +
                      Math.pow(point.z - prev.z, 2)
                    );
                    return total + distance;
                  }, 0).toFixed(3)
                } units</p>
              )}
            </div>
          </div>
        )}

        {/* Object Info */}
        {selectedObject && (
          <div className="property-group">
            <h5>Selected Object</h5>
            <div className="object-info">
              <p>Type: {selectedObject.type}</p>
              <p>Position: ({selectedObject.position.x.toFixed(2)}, {selectedObject.position.y.toFixed(2)}, {selectedObject.position.z.toFixed(2)})</p>
              <p>Rotation: ({selectedObject.rotation.x.toFixed(2)}, {selectedObject.rotation.y.toFixed(2)}, {selectedObject.rotation.z.toFixed(2)})</p>
              <p>Scale: ({selectedObject.scale.x.toFixed(2)}, {selectedObject.scale.y.toFixed(2)}, {selectedObject.scale.z.toFixed(2)})</p>
            </div>
          </div>
        )}
      </div>

      {/* Status Bar */}
      <div className="editor-status-bar">
        <span>Mode: {editMode}</span>
        {editMode === 'transform' && <span>Transform: {transformMode}</span>}
        {editMode === 'measure' && <span>Points: {measurementPoints.length}</span>}
        <span>Objects: {selectedObject ? '1 selected' : 'None selected'}</span>
      </div>

      {/* CAD Tutorial */}
      {showTutorial && (
        <CADTutorial onClose={() => setShowTutorial(false)} />
      )}
    </div>
  );
};

export default ModelEditor;
