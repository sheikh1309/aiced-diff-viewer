import { useState } from 'react';
import AnalysisEngine from './components/AnalysisEngine';

function App() {
  const [selectedRepo] = useState<string>('microservices-platform');

  return (
    <div className="min-h-screen relative overflow-hidden bg-gradient-to-br from-gray-950/80 via-slate-950/70 to-black/90">
      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute -top-40 -right-40 w-96 h-96 bg-gradient-to-r from-slate-600/4 to-gray-600/4 rounded-full blur-3xl"></div>
        <div className="absolute top-1/3 -left-40 w-[500px] h-[500px] bg-gradient-to-r from-gray-600/3 to-slate-600/3 rounded-full blur-3xl"></div>
        <div className="absolute bottom-1/4 right-1/3 w-80 h-80 bg-gradient-to-r from-blue-600/4 to-slate-600/4 rounded-full blur-3xl"></div>
      </div>
      
      <div className="absolute inset-0 opacity-30" style={{
        backgroundImage: `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23ffffff' fill-opacity='0.01'%3E%3Ccircle cx='30' cy='30' r='1'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")`
      }}></div>
      
      <div className="relative z-10 h-screen flex flex-col">
        <div className="p-6 pb-0">
          <h1 className="text-4xl font-bold text-white mb-2">Repository Analysis</h1>
          <p className="text-white/70 text-lg">Review and apply code changes with the Monaco diff editor</p>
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
