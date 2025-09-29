import React, { useState } from 'react';
import axios from 'axios';
import './App.css';
import MermaidDiagram from './MermaidDiagram'; // Ensure this component is in the same folder

function App() {
  const [prompt, setPrompt] = useState('');
  const [mermaidCode, setMermaidCode] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    setError('');
    // The line that caused flickering (`setMermaidCode('')`) is now permanently removed from here.

    try {
      const response = await axios.post('http://localhost:5001/api/generate-mermaid', {
        prompt,
      });
      
      // Set the new code only after it has been successfully received
      setMermaidCode(response.data.mermaidCode);

    } catch (err) {
      console.error('Error fetching Mermaid code:', err);
      setError('Failed to generate diagram. Please try again.');
      setMermaidCode(''); // Only clear the diagram if the API call fails
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="App">
      <h1>Flowchart Generator</h1>
      <form onSubmit={handleSubmit}>
        <textarea
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          placeholder="Describe the flowchart you want to create..."
          rows={4}
        />
        <button type="submit" disabled={isLoading}>
          {isLoading ? 'Generating...' : 'Generate Flowchart'}
        </button>
      </form>

      {error && <p className="error">{error}</p>}

      {/* This section renders the diagram component */}
      {mermaidCode && (
        <div className="diagram-container">
          <h2>Generated Flowchart</h2>
          <MermaidDiagram code={mermaidCode} />
        </div>
      )}
    </div>
  );
}

export default App;
