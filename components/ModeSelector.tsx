
import React from 'react';
import { AppMode } from '../types';
import { LeafIcon } from './icons/LeafIcon';
import { BookIcon } from './icons/BookIcon';

interface ModeSelectorProps {
  selectedMode: AppMode;
  onSelectMode: (mode: AppMode) => void;
}

export const ModeSelector: React.FC<ModeSelectorProps> = ({ selectedMode, onSelectMode }) => {
  const getButtonClasses = (mode: AppMode) => {
    const baseClasses = "flex-1 text-center py-3 px-4 rounded-lg font-semibold transition duration-300 flex items-center justify-center gap-2";
    if (selectedMode === mode) {
      return `${baseClasses} bg-brand-green text-white shadow`;
    }
    return `${baseClasses} bg-gray-200 text-gray-600 hover:bg-gray-300`;
  };

  return (
    <div className="flex bg-gray-100 p-1 rounded-xl">
      <button className={getButtonClasses('food')} onClick={() => onSelectMode('food')}>
        <LeafIcon />
        Por Alimento
      </button>
      <button className={getButtonClasses('recipe')} onClick={() => onSelectMode('recipe')}>
        <BookIcon />
        Por Receita
      </button>
    </div>
  );
};
