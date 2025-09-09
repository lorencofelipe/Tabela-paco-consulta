
import React from 'react';

export const Header: React.FC = () => {
  return (
    <header className="bg-brand-green shadow-md">
      <div className="container mx-auto px-4 py-4">
        <h1 className="text-2xl md:text-3xl font-bold text-white text-center">
          Analisador Nutricional TACO
        </h1>
        <p className="text-center text-green-100 mt-1">
          Consulte alimentos e analise receitas com IA
        </p>
      </div>
    </header>
  );
};
