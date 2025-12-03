import React, { useState } from 'react';
import './AccordionApproach.css';

// APPROACH 3: Accordion/Drawer Interface
// Replace the prompts list section with this accordion approach

const AccordionApproach = ({ userPrompt, enhancedPrompts, selectedPrompt, handlePromptSelect }) => {
  const [openAccordions, setOpenAccordions] = useState(new Set(['original'])); // Open original by default
  
  const toggleAccordion = (id) => {
    const newOpen = new Set(openAccordions);
    if (newOpen.has(id)) {
      newOpen.delete(id);
    } else {
      newOpen.add(id);
    }
    setOpenAccordions(newOpen);
  };

  const allPrompts = [
    { id: 'original', label: 'Original Prompt', content: userPrompt, type: 'original' },
    ...enhancedPrompts.map((item, index) => ({
      id: `enhanced-${index}`,
      label: `Enhanced Version ${item.iteration}`,
      content: item.prompt,
      type: 'enhanced',
      timestamp: item.timestamp
    }))
  ];

  return (
    <div className="prompt-accordion-container">
      <div className="accordion-header">
        <h3>Generated Prompts ({allPrompts.length})</h3>
        <div className="accordion-controls">
          <button 
            className="btn btn-sm btn-outline"
            onClick={() => setOpenAccordions(new Set(allPrompts.map(p => p.id)))}
          >
            Expand All
          </button>
          <button 
            className="btn btn-sm btn-outline"
            onClick={() => setOpenAccordions(new Set())}
          >
            Collapse All
          </button>
        </div>
      </div>

      <div className="accordion-list">
        {allPrompts.map((prompt) => {
          const isOpen = openAccordions.has(prompt.id);
          const isSelected = selectedPrompt === prompt.content;
          
          return (
            <div key={prompt.id} className={`accordion-item ${isSelected ? 'selected' : ''}`}>
              <div 
                className="accordion-toggle"
                onClick={() => toggleAccordion(prompt.id)}
              >
                <div className="accordion-toggle-left">
                  <span className="accordion-icon">{isOpen ? '▼' : '▶'}</span>
                  <span className="accordion-label">{prompt.label}</span>
                  {isSelected && <span className="accordion-selected">✓ Selected</span>}
                </div>
                
                <div className="accordion-toggle-right">
                  {prompt.timestamp && (
                    <span className="accordion-timestamp">{prompt.timestamp}</span>
                  )}
                  <span className="accordion-preview">
                    {prompt.content.substring(0, 50)}...
                  </span>
                </div>
              </div>
              
              {isOpen && (
                <div className="accordion-content">
                  <div className="accordion-text">
                    {prompt.content}
                  </div>
                  
                  <div className="accordion-actions">
                    <button
                      className={`btn btn-sm ${isSelected ? 'btn-primary' : 'btn-outline'}`}
                      onClick={() => handlePromptSelect(prompt.content)}
                    >
                      {isSelected ? '✓ Selected' : 'Select This Prompt'}
                    </button>
                    
                    <button
                      className="btn btn-sm btn-secondary"
                      onClick={() => navigator.clipboard.writeText(prompt.content)}
                    >
                      📋 Copy
                    </button>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default AccordionApproach;
