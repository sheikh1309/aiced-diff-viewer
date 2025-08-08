import React, { useEffect, useState } from 'react';
import DiffViewer from './DiffViewer';
import { DiffSession } from '../types/DiffSession';
import AicedApiService from './api/AicedApiService';
import { getSessionIdFromUrl } from './utils/urlUtils';

interface AnalysisEngineProps {
  selectedRepo: string | null;
  isAnalyzing: boolean;
  onAnalysisComplete: () => void;
  onClose?: () => void;
}

const AnalysisEngine: React.FC<AnalysisEngineProps> = ({ selectedRepo, onAnalysisComplete, onClose }) => {
  const [diffSession, setDiffSession] = useState<DiffSession | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [apiService] = useState(() => new AicedApiService());

  useEffect(() => {
    const loadSession = async () => {
      setLoading(true);
      setError(null);
      
      try {
        // First try to get session ID from URL
        const sessionId = getSessionIdFromUrl();
        
        if (sessionId) {
          console.log('Loading session from API:', sessionId);
          const sessionData = await apiService.getSession(sessionId);
          
          // Transform the backend data to match our frontend structure
          const transformedSession: DiffSession = {
            id: sessionData.id,
            repository_name: sessionData.repository_name,
            repository_path: sessionData.repository_path,
            files: sessionData.files.map((file: any) => ({
              file_path: file.file_path,
              changes: file.changes.map((change: any) => ({
                id: change.id,
                change_type: change.change_type,
                line_number: change.line_number,
                old_content: change.old_content,
                new_content: change.new_content,
                applied: sessionData.applied_changes.includes(change.id),
                reason: change.reason
              })),
              original_content: file.original_content,
              preview_content: file.preview_content,
              file_type: file.file_type
            })),
            applied_changes: Array.from(sessionData.applied_changes || []),
            status: sessionData.status
          };
          
          setDiffSession(transformedSession);
          onAnalysisComplete();
        } else {
          setError('No session ID found in URL. Please access this page through the AICED CLI tool.');
        }
      } catch (err) {
        console.error('Failed to load session:', err);
        setError(`Failed to load session: ${err instanceof Error ? err.message : 'Unknown error'}`);
      } finally {
        setLoading(false);
      }
    };

    loadSession();
  }, [selectedRepo, onAnalysisComplete, apiService]);

  const handleApplyChange = async (fileIndex: number, changeId: string) => {
    if (!diffSession) return;
    
    try {
      const success = await apiService.applyChange(diffSession.id, changeId);
      
      if (success) {
        // Update local state to reflect the applied change
        const updatedSession = { ...diffSession };
        const change = updatedSession.files[fileIndex].changes.find(c => c.id === changeId);
        if (change) {
          change.applied = true;
          if (!updatedSession.applied_changes.includes(changeId)) {
            updatedSession.applied_changes.push(changeId);
          }
          setDiffSession(updatedSession);
        }
      }
    } catch (error) {
      console.error('Failed to apply change:', error);
      setError(`Failed to apply change: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  };

  const handleApplyAllChanges = async (fileIndex: number) => {
    if (!diffSession) return;
    
    try {
      const file = diffSession.files[fileIndex];
      const unappliedChanges = file.changes.filter(change => !change.applied);
      
      // Apply each change sequentially
      for (const change of unappliedChanges) {
        await apiService.applyChange(diffSession.id, change.id);
      }
      
      // Update local state
      const updatedSession = { ...diffSession };
      unappliedChanges.forEach(change => {
        change.applied = true;
        if (!updatedSession.applied_changes.includes(change.id)) {
          updatedSession.applied_changes.push(change.id);
        }
      });
      setDiffSession(updatedSession);
      
    } catch (error) {
      console.error('Failed to apply all changes:', error);
      setError(`Failed to apply changes: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  };

  const handleCompleteSession = async () => {
    if (!diffSession) return;
    
    try {
      await apiService.completeSession(diffSession.id);
      onClose?.();
    } catch (error) {
      console.error('Failed to complete session:', error);
      setError(`Failed to complete session: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  };

  return (
    <div className="h-full">
      {loading && (
        <div className="flex flex-col items-center justify-center h-full text-center">
          <div className="w-16 h-16 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto mb-6"></div>
          <div className="text-2xl font-semibold text-gray-200 mb-4">
            Loading Session...
          </div>
          <div className="text-gray-400">
            Connecting to AICED CLI backend
          </div>
        </div>
      )}

      {error && (
        <div className="flex flex-col items-center justify-center h-full text-center p-8">
          <div className="w-24 h-24 bg-red-500 rounded-full flex items-center justify-center mb-8 shadow-lg">
            <svg className="w-12 h-12 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </div>
          <h3 className="text-3xl font-semibold text-gray-200 mb-4">Connection Error</h3>
          <p className="text-gray-400 text-lg mb-8 max-w-md">
            {error}
          </p>
          <button
            onClick={() => window.location.reload()}
            className="px-8 py-3 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 transition-all duration-200"
          >
            Retry
          </button>
        </div>
      )}

      {diffSession && !loading && !error && (
        <DiffViewer
          diffSession={diffSession}
          onApplyChange={handleApplyChange}
          onApplyAllChanges={handleApplyAllChanges}
          onClose={handleCompleteSession}
        />
      )}
    </div>
  );
};

export default AnalysisEngine;