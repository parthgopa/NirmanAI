import React, { useState } from 'react';
import './CADTutorial.css';

const CADTutorial = ({ onClose }) => {
  const [currentStep, setCurrentStep] = useState(0);

  const tutorialSteps = [
    {
      title: "Welcome to CAD Editor",
      content: "This powerful 3D model editor includes all the essential CAD tools you need for mechanical design and 3D modeling.",
      image: "🎯",
      features: [
        "Transform tools (Move, Rotate, Scale)",
        "Measurement and annotation tools",
        "Material and lighting controls",
        "Primitive shape creation",
        "Layer management system",
        "Export in multiple formats"
      ]
    },
    {
      title: "View Modes",
      content: "Switch between different interaction modes to perform specific tasks.",
      image: "👁️",
      features: [
        "👁️ View Mode: Navigate and inspect your model",
        "🔄 Transform Mode: Move, rotate, and scale objects",
        "📏 Measure Mode: Take precise measurements",
        "🧲 Snap Mode: Snap to grid for precision"
      ]
    },
    {
      title: "Transform Tools",
      content: "Precisely modify your 3D objects with professional transformation controls.",
      image: "🔄",
      features: [
        "↔️ Move: Translate objects in 3D space",
        "🔄 Rotate: Rotate around X, Y, Z axes",
        "📏 Scale: Resize uniformly or per axis",
        "Visual gizmos for precise control",
        "Undo/Redo support for all operations"
      ]
    },
    {
      title: "Measurement Tools",
      content: "Take accurate measurements between any points in your 3D model.",
      image: "📏",
      features: [
        "Click points to measure distances",
        "Real-time distance calculation",
        "Multiple measurement points",
        "Visual measurement lines",
        "Export measurement data"
      ]
    },
    {
      title: "Primitive Shapes",
      content: "Add basic geometric shapes to build complex models.",
      image: "⬜",
      features: [
        "⬜ Box: Rectangular prisms",
        "⚪ Sphere: Perfect spheres",
        "🔵 Cylinder: Cylindrical shapes",
        "🔺 Cone: Conical shapes",
        "⭕ Torus: Donut shapes"
      ]
    },
    {
      title: "Material Properties",
      content: "Customize the appearance of your models with advanced material controls.",
      image: "🎨",
      features: [
        "Color picker for custom colors",
        "Metalness slider (0-1)",
        "Roughness control (0-1)",
        "Opacity/transparency settings",
        "Real-time material preview"
      ]
    },
    {
      title: "Layer Management",
      content: "Organize your model components using a professional layer system.",
      image: "📚",
      features: [
        "Create multiple layers",
        "Show/hide layer visibility",
        "Color-coded layer system",
        "Assign objects to layers",
        "Delete unused layers"
      ]
    },
    {
      title: "Lighting Controls",
      content: "Professional lighting setup for better visualization and rendering.",
      image: "💡",
      features: [
        "🌅 Ambient: Overall scene lighting",
        "☀️ Directional: Sun-like lighting",
        "💡 Point: Localized light sources",
        "🔦 Spot: Focused beam lighting",
        "Real-time shadow casting"
      ]
    },
    {
      title: "Export Options",
      content: "Export your models in various formats for different applications.",
      image: "💾",
      features: [
        "📁 GLB: 3D web format",
        "📁 OBJ: Universal 3D format",
        "📁 STL: 3D printing format",
        "📁 PLY: Research format",
        "📁 JSON: Scene data export"
      ]
    },
    {
      title: "Advanced Features",
      content: "Professional CAD features for complex modeling tasks.",
      image: "⚡",
      features: [
        "↶↷ Undo/Redo system",
        "🗂️ Cross-section analysis",
        "🎬 Animation controls",
        "📐 Dimension display",
        "🧲 Grid snapping",
        "📝 Annotation system"
      ]
    }
  ];

  const nextStep = () => {
    if (currentStep < tutorialSteps.length - 1) {
      setCurrentStep(currentStep + 1);
    }
  };

  const prevStep = () => {
    if (currentStep > 0) {
      setCurrentStep(currentStep - 1);
    }
  };

  const currentTutorial = tutorialSteps[currentStep];

  return (
    <div className="cad-tutorial-overlay">
      <div className="cad-tutorial-modal">
        <div className="tutorial-header">
          <h2>{currentTutorial.title}</h2>
          <button className="close-tutorial" onClick={onClose}>
            ✕
          </button>
        </div>

        <div className="tutorial-content">
          <div className="tutorial-icon">
            {currentTutorial.image}
          </div>
          
          <p className="tutorial-description">
            {currentTutorial.content}
          </p>

          <div className="tutorial-features">
            <h4>Key Features:</h4>
            <ul>
              {currentTutorial.features.map((feature, index) => (
                <li key={index}>{feature}</li>
              ))}
            </ul>
          </div>
        </div>

        <div className="tutorial-navigation">
          <div className="tutorial-progress">
            <span>{currentStep + 1} of {tutorialSteps.length}</span>
            <div className="progress-bar">
              <div 
                className="progress-fill"
                style={{ width: `${((currentStep + 1) / tutorialSteps.length) * 100}%` }}
              ></div>
            </div>
          </div>

          <div className="tutorial-buttons">
            <button 
              className="tutorial-btn secondary"
              onClick={prevStep}
              disabled={currentStep === 0}
            >
              ← Previous
            </button>
            
            {currentStep === tutorialSteps.length - 1 ? (
              <button 
                className="tutorial-btn primary"
                onClick={onClose}
              >
                Get Started! 🚀
              </button>
            ) : (
              <button 
                className="tutorial-btn primary"
                onClick={nextStep}
              >
                Next →
              </button>
            )}
          </div>
        </div>

        <div className="tutorial-dots">
          {tutorialSteps.map((_, index) => (
            <button
              key={index}
              className={`tutorial-dot ${index === currentStep ? 'active' : ''}`}
              onClick={() => setCurrentStep(index)}
            />
          ))}
        </div>
      </div>
    </div>
  );
};

export default CADTutorial;
