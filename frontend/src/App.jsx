import React, { useState, useEffect } from "react";
import Layout from "./components/Layout/Layout";
import PromptEnhancer from "./components/PromptEnhancer/PromptEnhancer";
import ModelViewer from "./components/ModelViewer/ModelViewer";
import generationService from "./services/generationService";
import "./styles/theme.css";
import "./App.css";

export default function App() {
  const [status, setStatus] = useState("Ready");
  const [isLoading, setIsLoading] = useState(false);
  const [modelUrl, setModelUrl] = useState(null);

  // Cleanup polling on component unmount
  useEffect(() => {
    return () => {
      generationService.stopPolling();
    };
  }, []);

  const handlePromptConfirm = async (finalPrompt) => {
    // Clear previous model
    setModelUrl(null);
    setIsLoading(true);
    setStatus("Starting generation...");

    try {
      const taskId = await generationService.startGeneration(finalPrompt);
      
      generationService.startPolling(
        taskId,
        // onStatusUpdate
        (statusData) => {
          setStatus(generationService.formatStatus(statusData));
        },
        // onComplete
        (modelUrl) => {
          setModelUrl(modelUrl);
          setIsLoading(false);
          setStatus("Ready");
        },
        // onError
        (errorMessage) => {
          setIsLoading(false);
          setStatus(errorMessage);
        }
      );
    } catch (error) {
      setIsLoading(false);
      setStatus(`Error: ${error.message}`);
    }
  };

  return (
    <Layout>
      <div className="app-workspace">
        {/* Left Panel - Prompt Enhancement */}
        <div className="prompt-panel">
          <div className="panel-header">
            <h2 className="panel-title">
              AI Model Generator
            </h2>
            <p className="panel-subtitle">
              Transform your ideas into 3D models
            </p>
          </div>
          
          <div className="panel-content">
            <PromptEnhancer 
              onPromptConfirm={handlePromptConfirm}
              isGenerating={isLoading}
            />
          </div>
        </div>

        {/* Right Panel - 3D Viewer */}
        <div className="viewer-panel">
          <div className="viewer-header">
            <h3 className="viewer-title">3D Model Preview</h3>
            <div className="viewer-controls">
              {(isLoading || status !== "Ready") && (
                <div className="status-badge">
                  {isLoading && <div className="spinner-sm"></div>}
                  <span className={`status-text ${isLoading ? 'status-info' : 'status-success'}`}>
                    {status}
                  </span>
                </div>
              )}
            </div>
          </div>
          
          <div className="viewer-content">
            <ModelViewer 
              modelUrl={modelUrl}
              isLoading={isLoading}
              status={status}
            />
          </div>
        </div>
      </div>
    </Layout>
  );
}
