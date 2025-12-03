import React, { useState } from 'react';
import APIService from '../../API';
import './PromptEnhancer.css';

const PromptEnhancer = ({ onPromptConfirm, isGenerating }) => {
  const [userPrompt, setUserPrompt] = useState('');
  const [enhancedPrompts, setEnhancedPrompts] = useState([]);
  const [selectedPrompt, setSelectedPrompt] = useState('');
  const [currentIteration, setCurrentIteration] = useState(0);
  const [isEnhancing, setIsEnhancing] = useState(false);
  const [showEnhancer, setShowEnhancer] = useState(false);
  const [expandedCards, setExpandedCards] = useState(new Set());
  const [showPromptModal, setShowPromptModal] = useState(false);

  const maxIterations = 5;

  const createEnhancementPrompt = (originalPrompt, iteration) => {
    const basePrompt = `You are an expert 3D modeling prompt engineer specializing in mechanical domain objects. 
    
User's original idea: "${originalPrompt}"

Your task is to create a detailed, professional 3D modeling prompt that will generate high-quality mechanical components or objects. 

Requirements:
1. Focus on mechanical engineering aspects (materials, tolerances, surface finishes, functional features)
2. Include specific geometric details and proportions
3. Mention appropriate materials (steel, aluminum, plastic, etc.)
4. Add lighting and rendering preferences for technical visualization
5. Specify any mechanical features like threads, chamfers, fillets, or surface textures
6. Keep it concise but comprehensive (max 150 words)

${iteration > 0 ? `This is iteration ${iteration + 1}/5. Make this version more specific and technically detailed than the previous versions.` : ''}

Generate ONLY the enhanced prompt, no explanations or additional text:`;

    return basePrompt;
  };

  const enhancePrompt = async () => {
    if (!userPrompt.trim()) return;
    
    setIsEnhancing(true);
    setShowEnhancer(true);
    
    try {
      const enhancementPrompt = createEnhancementPrompt(userPrompt, currentIteration);
      
      await APIService({
        question: enhancementPrompt,
        onResponse: (response) => {
          const enhancedText = response.candidates?.[0]?.content?.parts?.[0]?.text || userPrompt;
          
          setEnhancedPrompts(prev => [...prev, {
            iteration: currentIteration + 1,
            prompt: enhancedText.trim(),
            timestamp: new Date().toLocaleTimeString()
          }]);
          
          setSelectedPrompt(enhancedText.trim());
          setCurrentIteration(prev => prev + 1);
          setIsEnhancing(false);
        }
      });
    } catch (error) {
      console.error('Error enhancing prompt:', error);
      setIsEnhancing(false);
    }
  };

  const handlePromptSelect = (prompt) => {
    setSelectedPrompt(prompt);
  };

  const handleConfirmPrompt = () => {
    if (selectedPrompt.trim()) {
      onPromptConfirm(selectedPrompt);
      resetEnhancer();
    }
  };

  const resetEnhancer = () => {
    setEnhancedPrompts([]);
    setSelectedPrompt('');
    setCurrentIteration(0);
    setShowEnhancer(false);
    setExpandedCards(new Set());
  };

  const canEnhanceMore = currentIteration < maxIterations && !isEnhancing;

  return (
    <div className="prompt-enhancer">
      <div className="prompt-input-section">
        <div className="input-group">
          <label htmlFor="user-prompt" className="input-label">
            Describe your 3D model idea
          </label>
          <textarea
            id="user-prompt"
            className="input textarea"
            value={userPrompt}
            onChange={(e) => setUserPrompt(e.target.value)}
            placeholder="e.g., a gear wheel, hydraulic cylinder, bearing assembly, etc."
            rows={5}
            disabled={isGenerating}
          />
        </div>

        <div className="action-buttons">
          {!showEnhancer ? (
            <button
              className="btn btn-secondary"
              onClick={enhancePrompt}
              disabled={!userPrompt.trim() || isEnhancing || isGenerating}
            >
              {isEnhancing ? (
                <>
                  <div className="spinner"></div>
                  Enhancing...
                </>
              ) : (
                '✨ Enhance with AI'
              )}
            </button>
          ) : (
            <div className="enhancer-actions">
              {canEnhanceMore && (
                <button
                  className="btn btn-outline btn-sm"
                  onClick={enhancePrompt}
                  disabled={isEnhancing || isGenerating}
                >
                  {isEnhancing ? (
                    <>
                      <div className="spinner"></div>
                      Enhancing...
                    </>
                  ) : (
                    `Enhance More (${currentIteration}/${maxIterations})`
                  )}
                </button>
              )}
              
              <button
                className="btn btn-secondary btn-sm"
                onClick={resetEnhancer}
                disabled={isEnhancing || isGenerating}
              >
                Start Over
              </button>
            </div>
          )}

          <button
            className="btn btn-primary"
            onClick={() => showEnhancer ? handleConfirmPrompt() : onPromptConfirm(userPrompt)}
            disabled={!userPrompt.trim() || isGenerating || (showEnhancer && !selectedPrompt)}
          >
            {isGenerating ? (
              <>
                <div className="spinner"></div>
                Generating...
              </>
            ) : (
              'Generate 3D Model'
            )}
          </button>
        </div>
      </div>

      {showEnhancer && enhancedPrompts.length > 0 && (
        <div className="enhanced-prompts-section">
          <h3 className="section-title">Enhanced Prompts</h3>
          <p className="section-subtitle">
            Click the button below to view and select from all generated prompts:
          </p>
          
          <div className="prompt-summary">
            <div className="summary-stats">
              <span className="stat-item">
                <strong>{enhancedPrompts.length + 1}</strong> prompts generated
              </span>
              <span className="stat-item">
                <strong>{currentIteration}</strong> iterations completed
              </span>
            </div>
            
            {selectedPrompt && (
              <div className="selected-prompt-preview">
                <h4>✓ Selected for Generation</h4>
                <div className="preview-content">
                  {selectedPrompt.length > 120 
                    ? `${selectedPrompt.substring(0, 120)}...` 
                    : selectedPrompt
                  }
                </div>
              </div>
            )}
            
            <button 
              className="btn btn-primary btn-lg modal-trigger-btn"
              onClick={() => setShowPromptModal(true)}
            >
              📄 View All Prompts
            </button>
          </div>
        </div>
      )}

      {/* Prompt Modal */}
      {showPromptModal && (
        <div className="prompt-modal-overlay" onClick={() => setShowPromptModal(false)}>
          <div className="prompt-modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>All Generated Prompts</h3>
              <button 
                className="close-btn"
                onClick={() => setShowPromptModal(false)}
              >
                ×
              </button>
            </div>
            
            <div className="modal-content">
              {/* Original Prompt */}
              <div className={`modal-prompt-card ${selectedPrompt === userPrompt ? 'selected' : ''}`}>
                <div className="modal-prompt-header">
                  <span className="modal-prompt-label">Original Prompt</span>
                  <button 
                    className="select-btn"
                    onClick={() => {
                      handlePromptSelect(userPrompt);
                      setShowPromptModal(false);
                    }}
                  >
                    {selectedPrompt === userPrompt ? '✓ Selected' : 'Select'}
                  </button>
                </div>
                <div className="modal-prompt-content">{userPrompt}</div>
              </div>

              {/* Enhanced Prompts */}
              {enhancedPrompts.map((item, index) => (
                <div 
                  key={index}
                  className={`modal-prompt-card ${selectedPrompt === item.prompt ? 'selected' : ''}`}
                >
                  <div className="modal-prompt-header">
                    <div>
                      <span className="modal-prompt-label">Enhanced Version {item.iteration}</span>
                      <span className="modal-prompt-meta">{item.timestamp}</span>
                    </div>
                    <button 
                      className="select-btn"
                      onClick={() => {
                        handlePromptSelect(item.prompt);
                        setShowPromptModal(false);
                      }}
                    >
                      {selectedPrompt === item.prompt ? '✓ Selected' : 'Select'}
                    </button>
                  </div>
                  <div className="modal-prompt-content">{item.prompt}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default PromptEnhancer;
