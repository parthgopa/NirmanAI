import React, { useState, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Box, Sphere, Cylinder, Cone, Torus, Text, Html } from '@react-three/drei';
import * as THREE from 'three';

// Primitive Shape Creator
export const PrimitiveShapes = ({ onAddShape, selectedTool }) => {
  const shapes = [
    { name: 'box', icon: '⬜', component: Box },
    { name: 'sphere', icon: '⚪', component: Sphere },
    { name: 'cylinder', icon: '🔵', component: Cylinder },
    { name: 'cone', icon: '🔺', component: Cone },
    { name: 'torus', icon: '⭕', component: Torus }
  ];

  return (
    <div className="primitive-shapes">
      <h5>Add Shapes</h5>
      <div className="shape-buttons">
        {shapes.map((shape) => (
          <button
            key={shape.name}
            className={`shape-btn ${selectedTool === shape.name ? 'active' : ''}`}
            onClick={() => onAddShape(shape.name)}
            title={`Add ${shape.name}`}
          >
            {shape.icon} {shape.name}
          </button>
        ))}
      </div>
    </div>
  );
};

// Dimension Display Component
export const DimensionDisplay = ({ object }) => {
  if (!object || !object.geometry) return null;

  const bbox = new THREE.Box3().setFromObject(object);
  const size = bbox.getSize(new THREE.Vector3());

  return (
    <div className="dimension-display">
      <h5>Dimensions</h5>
      <div className="dimension-item">
        <span>Width (X):</span>
        <span>{size.x.toFixed(3)} units</span>
      </div>
      <div className="dimension-item">
        <span>Height (Y):</span>
        <span>{size.y.toFixed(3)} units</span>
      </div>
      <div className="dimension-item">
        <span>Depth (Z):</span>
        <span>{size.z.toFixed(3)} units</span>
      </div>
      <div className="dimension-item">
        <span>Volume:</span>
        <span>{(size.x * size.y * size.z).toFixed(3)} units³</span>
      </div>
    </div>
  );
};

// Snap Grid Component
export const SnapGrid = ({ enabled, size = 20, divisions = 20, snapSize = 0.5 }) => {
  if (!enabled) return null;

  return (
    <>
      <gridHelper args={[size, divisions, '#6f6f6f', '#6f6f6f']} />
      <Html>
        <div className="snap-indicator">
          Snap: {snapSize} units
        </div>
      </Html>
    </>
  );
};

// Layer Manager Component
export const LayerManager = ({ layers, onLayerToggle, onLayerAdd, onLayerDelete }) => {
  const [newLayerName, setNewLayerName] = useState('');

  const handleAddLayer = () => {
    if (newLayerName.trim()) {
      onLayerAdd(newLayerName.trim());
      setNewLayerName('');
    }
  };

  return (
    <div className="layer-manager">
      <h5>Layers</h5>
      <div className="layer-list">
        {layers.map((layer) => (
          <div key={layer.id} className="layer-item">
            <input
              type="checkbox"
              checked={layer.visible}
              onChange={() => onLayerToggle(layer.id)}
            />
            <span className="layer-name">{layer.name}</span>
            <div className="layer-color" style={{ backgroundColor: layer.color }}></div>
            <button
              className="layer-delete-btn"
              onClick={() => onLayerDelete(layer.id)}
              title="Delete Layer"
            >
              🗑️
            </button>
          </div>
        ))}
      </div>
      <div className="add-layer">
        <input
          type="text"
          placeholder="New layer name"
          value={newLayerName}
          onChange={(e) => setNewLayerName(e.target.value)}
          onKeyPress={(e) => e.key === 'Enter' && handleAddLayer()}
        />
        <button onClick={handleAddLayer}>Add</button>
      </div>
    </div>
  );
};

// Cross-Section Tool
export const CrossSectionTool = ({ object, plane, onPlaneChange }) => {
  if (!object) return null;

  const planes = [
    { name: 'XY', normal: [0, 0, 1], icon: '⬜' },
    { name: 'XZ', normal: [0, 1, 0], icon: '⬛' },
    { name: 'YZ', normal: [1, 0, 0], icon: '🔳' }
  ];

  return (
    <div className="cross-section-tool">
      <h5>Cross Section</h5>
      <div className="plane-buttons">
        {planes.map((p) => (
          <button
            key={p.name}
            className={`plane-btn ${plane === p.name ? 'active' : ''}`}
            onClick={() => onPlaneChange(p.name, p.normal)}
          >
            {p.icon} {p.name}
          </button>
        ))}
      </div>
    </div>
  );
};

// Animation Controls
export const AnimationControls = ({ object, onAnimationChange }) => {
  const [isAnimating, setIsAnimating] = useState(false);
  const [animationType, setAnimationType] = useState('rotate');
  const [speed, setSpeed] = useState(1);

  const animationTypes = [
    { name: 'rotate', icon: '🔄' },
    { name: 'bounce', icon: '⬆️⬇️' },
    { name: 'pulse', icon: '💓' },
    { name: 'orbit', icon: '🌍' }
  ];

  const toggleAnimation = () => {
    setIsAnimating(!isAnimating);
    onAnimationChange({
      enabled: !isAnimating,
      type: animationType,
      speed: speed
    });
  };

  return (
    <div className="animation-controls">
      <h5>Animation</h5>
      <div className="animation-types">
        {animationTypes.map((type) => (
          <button
            key={type.name}
            className={`anim-btn ${animationType === type.name ? 'active' : ''}`}
            onClick={() => setAnimationType(type.name)}
          >
            {type.icon}
          </button>
        ))}
      </div>
      <div className="animation-settings">
        <label>Speed:</label>
        <input
          type="range"
          min="0.1"
          max="3"
          step="0.1"
          value={speed}
          onChange={(e) => setSpeed(parseFloat(e.target.value))}
        />
        <span>{speed}x</span>
      </div>
      <button
        className={`play-btn ${isAnimating ? 'active' : ''}`}
        onClick={toggleAnimation}
      >
        {isAnimating ? '⏸️ Pause' : '▶️ Play'}
      </button>
    </div>
  );
};

// Export Options Component
export const ExportOptions = ({ onExport }) => {
  const exportFormats = [
    { name: 'GLB', extension: '.glb', description: '3D Binary Format' },
    { name: 'OBJ', extension: '.obj', description: 'Wavefront OBJ' },
    { name: 'STL', extension: '.stl', description: '3D Printing Format' },
    { name: 'PLY', extension: '.ply', description: 'Polygon File Format' },
    { name: 'JSON', extension: '.json', description: 'Scene Data' }
  ];

  return (
    <div className="export-options">
      <h5>Export Model</h5>
      <div className="export-formats">
        {exportFormats.map((format) => (
          <button
            key={format.name}
            className="export-btn"
            onClick={() => onExport(format.name.toLowerCase())}
            title={format.description}
          >
            📁 {format.name}
          </button>
        ))}
      </div>
    </div>
  );
};

// History/Undo System
export const HistoryControls = ({ history, currentIndex, onUndo, onRedo, onClearHistory }) => {
  const canUndo = currentIndex > 0;
  const canRedo = currentIndex < history.length - 1;

  return (
    <div className="history-controls">
      <h5>History</h5>
      <div className="history-buttons">
        <button
          className={`history-btn ${!canUndo ? 'disabled' : ''}`}
          onClick={onUndo}
          disabled={!canUndo}
          title="Undo"
        >
          ↶ Undo
        </button>
        <button
          className={`history-btn ${!canRedo ? 'disabled' : ''}`}
          onClick={onRedo}
          disabled={!canRedo}
          title="Redo"
        >
          ↷ Redo
        </button>
        <button
          className="history-btn"
          onClick={onClearHistory}
          title="Clear History"
        >
          🗑️ Clear
        </button>
      </div>
      <div className="history-info">
        Step {currentIndex + 1} of {history.length}
      </div>
    </div>
  );
};

// Lighting Controls
export const LightingControls = ({ lighting, onLightingChange }) => {
  const lightTypes = [
    { name: 'ambient', icon: '🌅', label: 'Ambient' },
    { name: 'directional', icon: '☀️', label: 'Sun' },
    { name: 'point', icon: '💡', label: 'Point' },
    { name: 'spot', icon: '🔦', label: 'Spot' }
  ];

  return (
    <div className="lighting-controls">
      <h5>Lighting</h5>
      {lightTypes.map((light) => (
        <div key={light.name} className="light-control">
          <label>
            {light.icon} {light.label}:
          </label>
          <input
            type="range"
            min="0"
            max="2"
            step="0.1"
            value={lighting[light.name] || 0.5}
            onChange={(e) => onLightingChange(light.name, parseFloat(e.target.value))}
          />
          <span>{(lighting[light.name] || 0.5).toFixed(1)}</span>
        </div>
      ))}
    </div>
  );
};

export default {
  PrimitiveShapes,
  DimensionDisplay,
  SnapGrid,
  LayerManager,
  CrossSectionTool,
  AnimationControls,
  ExportOptions,
  HistoryControls,
  LightingControls
};
