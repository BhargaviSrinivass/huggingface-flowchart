import React, { useEffect, useRef } from 'react';
import mermaid from 'mermaid';

function MermaidDiagram({ code }) {
  const containerRef = useRef(null);

  useEffect(() => {
    if (code && containerRef.current) {
      containerRef.current.innerHTML = ''; // Clear previous diagram
      
      try {
        mermaid.initialize({ startOnLoad: false, theme: 'default' });
        mermaid.render('mermaid-graph-svg', code)
          .then(({ svg }) => {
            if (containerRef.current) {
              containerRef.current.innerHTML = svg;
            }
          })
          .catch(err => {
            console.error("Mermaid rendering failed:", err);
            if (containerRef.current) {
              containerRef.current.innerHTML = `<p style="color:red;">Error rendering diagram.</p>`;
            }
          });
      } catch (err) {
        console.error("Error setting up Mermaid:", err);
      }
    }
  }, [code]);

  return <div ref={containerRef} />;
}

export default MermaidDiagram;
