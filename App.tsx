
import React, { useState, useCallback, useRef } from 'react';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';
import { Header } from './components/Header';
import { ModeSelector } from './components/ModeSelector';
import { NutrientDisplay } from './components/NutrientDisplay';
import { LoaderIcon } from './components/icons/LoaderIcon';
import { getNutritionalInfoForFood, analyzeRecipe } from './services/geminiService';
import { AnalysisResult, AppMode, RecipeAnalysisResult } from './types';
import { BookIcon } from './components/icons/BookIcon';
import { LeafIcon } from './components/icons/LeafIcon';
import { ErrorIcon } from './components/icons/ErrorIcon';
import { DownloadIcon } from './components/icons/DownloadIcon';

const App: React.FC = () => {
  const [mode, setMode] = useState<AppMode>('food');
  const [query, setQuery] = useState('');
  const [recipe, setRecipe] = useState('');
  const [result, setResult] = useState<AnalysisResult>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isExporting, setIsExporting] = useState(false);
  const exportRef = useRef<HTMLDivElement>(null);

  const handleFoodSearch = useCallback(async () => {
    if (!query.trim()) {
      setError('Por favor, insira o nome de um alimento.');
      return;
    }
    setIsLoading(true);
    setError(null);
    setResult(null);
    try {
      const data = await getNutritionalInfoForFood(query);
      if (data.error) {
          setError(data.error);
      } else {
          setResult(data);
      }
    } catch (err) {
      setError('Ocorreu um erro ao buscar as informações. Por favor, tente novamente.');
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  }, [query]);

  const handleRecipeAnalysis = useCallback(async () => {
    if (!recipe.trim()) {
      setError('Por favor, cole ou digite uma receita.');
      return;
    }
    setIsLoading(true);
    setError(null);
    setResult(null);
    try {
      const data = await analyzeRecipe(recipe);
      if (data.error) {
        setError(data.error);
      } else {
        setResult(data);
      }
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Ocorreu um erro desconhecido.';
      setError(`Ocorreu um erro ao analisar a receita. ${errorMessage}`);
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  }, [recipe]);

  const handleExportPdf = () => {
    const input = exportRef.current;
    if (!input) return;

    setIsExporting(true);

    const recipeName = (result as RecipeAnalysisResult)?.recipeName || 'analise-receita';
    const safeFilename = recipeName.replace(/[^a-z0-9]/gi, '_').toLowerCase();


    html2canvas(input, { scale: 2, useCORS: true, backgroundColor: '#ffffff' })
        .then((canvas) => {
            const imgData = canvas.toDataURL('image/png');
            const pdf = new jsPDF('p', 'mm', 'a4');
            const A4_WIDTH = 210;
            const A4_HEIGHT = 297;
            const MARGIN = 15;

            const pdfContentWidth = A4_WIDTH - MARGIN * 2;
            
            const canvasAspectRatio = canvas.width / canvas.height;
            const finalWidth = pdfContentWidth;
            const finalHeight = finalWidth / canvasAspectRatio;
            
            let currentHeight = MARGIN;

            pdf.setFontSize(16);
            pdf.text(recipeName, A4_WIDTH / 2, currentHeight, { align: 'center' });
            currentHeight += 10;
            
            pdf.addImage(imgData, 'PNG', MARGIN, currentHeight, finalWidth, finalHeight);
            
            pdf.save(`${safeFilename}.pdf`);
        })
        .catch(err => {
            console.error("Erro ao gerar PDF:", err);
            alert("Ocorreu um erro ao gerar o PDF. Tente novamente.");
        })
        .finally(() => {
            setIsExporting(false);
        });
  };

  return (
    <div className="min-h-screen bg-brand-gray-light font-sans text-brand-gray-dark">
      <Header />
      <main className="container mx-auto p-4 md:p-8 max-w-4xl">
        <div className="bg-white rounded-2xl shadow-lg p-6 md:p-8">
          <ModeSelector selectedMode={mode} onSelectMode={setMode} />

          {mode === 'food' ? (
            <div className="mt-6">
              <label htmlFor="food-search" className="block text-lg font-medium text-gray-700 mb-2">Consultar Alimento</label>
              <div className="flex flex-col sm:flex-row gap-3">
                <input
                  id="food-search"
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleFoodSearch()}
                  placeholder="Ex: Banana, pão de queijo..."
                  className="flex-grow p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-brand-green-light focus:border-brand-green"
                  disabled={isLoading}
                />
                <button
                  onClick={handleFoodSearch}
                  disabled={isLoading}
                  className="flex items-center justify-center gap-2 bg-brand-green hover:bg-brand-green-dark text-white font-bold py-3 px-6 rounded-lg transition duration-300 disabled:bg-gray-400"
                >
                  <LeafIcon />
                  {isLoading ? 'Buscando...' : 'Buscar'}
                </button>
              </div>
            </div>
          ) : (
            <div className="mt-6">
              <label htmlFor="recipe-input" className="block text-lg font-medium text-gray-700 mb-2">Analisar Receita</label>
              <p className="text-sm text-gray-500 mb-3">Cole sua receita abaixo para fazer a análise.</p>
              <textarea
                id="recipe-input"
                value={recipe}
                onChange={(e) => setRecipe(e.target.value)}
                placeholder="Ex:\nBolo de cenoura\n- 3 cenouras médias\n- 4 ovos\n- 2 xícaras de açúcar..."
                className="w-full h-48 p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-brand-green-light focus:border-brand-green"
                disabled={isLoading}
              />
              <div className="flex flex-col sm:flex-row gap-3 mt-3">
                 <button
                    onClick={handleExportPdf}
                    disabled={isExporting || !result || !('totals' in result)}
                    className="flex items-center justify-center gap-2 flex-grow bg-brand-gray-dark hover:bg-gray-600 text-white font-bold py-3 px-6 rounded-lg transition duration-300 disabled:bg-gray-300 disabled:text-gray-500"
                >
                    <DownloadIcon />
                    {isExporting ? 'Exportando...' : 'Exportar PDF'}
                </button>
                <button
                  onClick={handleRecipeAnalysis}
                  disabled={isLoading}
                  className="flex items-center justify-center gap-2 bg-brand-green hover:bg-brand-green-dark text-white font-bold py-3 px-6 rounded-lg transition duration-300 disabled:bg-gray-400"
                >
                  <BookIcon />
                  {isLoading ? 'Analisando...' : 'Analisar'}
                </button>
              </div>
            </div>
          )}

          <div className="mt-8">
            {isLoading && (
              <div className="flex flex-col items-center justify-center text-gray-500">
                <LoaderIcon />
                <p className="mt-2 text-lg">Processando sua solicitação...</p>
              </div>
            )}
            {error && (
              <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded-lg flex items-center gap-3">
                <ErrorIcon/>
                <span className="font-medium">{error}</span>
              </div>
            )}
            {result && !isLoading && <NutrientDisplay ref={exportRef} result={result} mode={mode} />}
            {!isLoading && !error && !result && (
              <div className="text-center text-gray-400 py-10">
                <p>Insira um alimento ou receita para ver os resultados.</p>
              </div>
            )}
          </div>
        </div>
        <footer className="text-center mt-8 text-sm text-gray-500">
          <p>Dados de alimentos genéricos baseados na Tabela TACO (4ª ed.). Dados de produtos de marca via Open Food Facts.</p>
          <p>Powered by Google Gemini API.</p>
        </footer>
      </main>
    </div>
  );
};

export default App;
