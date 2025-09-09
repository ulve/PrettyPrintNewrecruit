import React from 'react';

export const formatText = (text: string): React.ReactNode => {
  if (!text) return null;

  // Split text by formatting markers while preserving them
  const parts = text.split(/(\*\*\^\^[^*^]+\^\^\*\*|\*\*[^*]+\*\*|\^\^[^*^]+\^\^)/g);
  
  return parts.map((part, index) => {
    // Bold and italic: **^^text^^**
    if (part.match(/^\*\*\^\^.*\^\^\*\*$/)) {
      const innerText = part.slice(4, -4); // Remove **^^ and ^^**
      return <strong key={index}><em>{innerText}</em></strong>;
    }
    
    // Bold: **text**
    if (part.match(/^\*\*.*\*\*$/)) {
      const innerText = part.slice(2, -2); // Remove ** and **
      return <strong key={index}>{innerText}</strong>;
    }
    
    // Italic: ^^text^^
    if (part.match(/^\^\^.*\^\^$/)) {
      const innerText = part.slice(2, -2); // Remove ^^ and ^^
      return <em key={index}>{innerText}</em>;
    }
    
    // Regular text
    return part;
  });
};

export const stripFormatting = (text: string): string => {
  if (!text) return '';
  
  return text
    .replace(/\*\*\^\^([^*^]+)\^\^\*\*/g, '$1') // Bold italic
    .replace(/\*\*([^*]+)\*\*/g, '$1')          // Bold
    .replace(/\^\^([^*^]+)\^\^/g, '$1');        // Italic
};