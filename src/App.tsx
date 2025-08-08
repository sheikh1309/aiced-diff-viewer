import { useState } from 'react';
import AnalysisEngine from './AnalysisEngine';

function App() {
  const [selectedRepo] = useState<string>('microservices-platform');

  return (
    <div className="min-h-screen bg-gray-900">
      
      <div className="h-screen flex flex-col">
        <div className="p-6 pb-0 border-b border-gray-800">
          <h1 className="text-2xl font-semibold text-gray-100">Repository Analysis</h1>
        </div>
        
        <div className="flex-1 p-6 pt-4">
          <AnalysisEngine
            selectedRepo={selectedRepo}
            isAnalyzing={false}
            onAnalysisComplete={() => {}}
          />
        </div>
      </div>
    </div>
  );
}

export default App;
