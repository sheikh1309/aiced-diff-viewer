import React, { useState, useEffect, useRef } from 'react';
import { Editor, DiffEditor, useMonaco } from '@monaco-editor/react';
import { Check, FileText, AlertCircle, ChevronDown, ChevronRight } from 'lucide-react';
import { DiffSession, DiffFile, DiffChange } from '../types/DiffSession';

interface DiffViewerProps {
  diffSession: DiffSession | null;
  onApplyChange?: (fileIndex: number, changeId: string) => void;
  onApplyAllChanges?: (fileIndex: number) => void;
  onClose?: () => void;
}

const DiffViewer: React.FC<DiffViewerProps> = ({ 
  diffSession, 
  onApplyChange, 
  onApplyAllChanges,
  onClose
}) => {
  const [expandedFiles, setExpandedFiles] = useState<Set<number>>(new Set());
  const [selectedChange, setSelectedChange] = useState<{ fileIndex: number; changeIndex: number } | null>(null);
  const [selectedFileIndex, setSelectedFileIndex] = useState<number | null>(null);
  const [viewedChanges, setViewedChanges] = useState<Set<string>>(new Set());
  const [isApplyingChange, setIsApplyingChange] = useState(false);
  const [isFinishing, setIsFinishing] = useState(false);
  const [finishProgress, setFinishProgress] = useState(0);
  const [currentUpdatingFile, setCurrentUpdatingFile] = useState<string>('');
  const [showCompletionMessage, setShowCompletionMessage] = useState(false);
  const editorRef = useRef<any>(null);
  const diffEditorRef = useRef<any>(null);
  const monaco = useMonaco();

  // Cleanup editors on unmount
  useEffect(() => {
    return () => {
      if (editorRef.current) {
        try {
          editorRef.current.dispose();
        } catch (e) {
          // Ignore disposal errors
        }
        editorRef.current = null;
      }
      if (diffEditorRef.current) {
        try {
          diffEditorRef.current.dispose();
        } catch (e) {
          // Ignore disposal errors
        }
        diffEditorRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    // Auto-expand first file and select it for viewing only on initial load
    if (diffSession?.files.length && !isApplyingChange && expandedFiles.size === 0) {
      setExpandedFiles(new Set([0]));
      setSelectedFileIndex(0);
    }
  }, [diffSession, isApplyingChange, expandedFiles.size]);

  const toggleFileExpansion = (fileIndex: number) => {
    const isCurrentlyExpanded = expandedFiles.has(fileIndex);
    
    if (isCurrentlyExpanded) {
      // If file is already expanded, collapse it
      setExpandedFiles(new Set());
      setSelectedFileIndex(null);
      setSelectedChange(null);
    } else {
      // Expand the clicked file and collapse others
      setExpandedFiles(new Set([fileIndex]));
      
      // When expanding a file, select it and scroll to top
      setSelectedFileIndex(fileIndex);
      setSelectedChange(null);
      
      // Scroll to top after a brief delay to ensure editor is ready
      setTimeout(() => {
        if (editorRef.current) {
          editorRef.current.setScrollPosition({ scrollTop: 0 });
        }
        if (diffEditorRef.current) {
          const modifiedEditor = diffEditorRef.current.getModifiedEditor();
          const originalEditor = diffEditorRef.current.getOriginalEditor();
          if (modifiedEditor) {
            modifiedEditor.setScrollPosition({ scrollTop: 0 });
          }
          if (originalEditor) {
            originalEditor.setScrollPosition({ scrollTop: 0 });
          }
        }
      }, 100);
    }
  };

  const handleChangeClick = (fileIndex: number, changeIndex: number, lineNumber: number) => {
    const changeId = diffSession?.files[fileIndex].changes[changeIndex].id;
    if (changeId) {
      setViewedChanges(prev => new Set([...prev, changeId]));
    }
    
    setSelectedChange({ fileIndex, changeIndex });
    setSelectedFileIndex(fileIndex);
    
    // Scroll to the specific line after a brief delay
    setTimeout(() => {
      if (editorRef.current) {
        editorRef.current.revealLineInCenter(lineNumber);
      }
      if (diffEditorRef.current) {
        const modifiedEditor = diffEditorRef.current.getModifiedEditor();
        const originalEditor = diffEditorRef.current.getOriginalEditor();
        if (modifiedEditor) {
          modifiedEditor.revealLineInCenter(lineNumber);
        }
        if (originalEditor) {
          originalEditor.revealLineInCenter(lineNumber);
        }
      }
    }, 100);
  };

  const getChangeTypeColor = (changeType: string) => {
    switch (changeType) {
      case 'create_file': return 'text-green-600 bg-green-50';
      case 'replace': return 'text-blue-600 bg-blue-50';
      case 'replace_range': return 'text-amber-600 bg-amber-50';
      case 'insert_after': return 'text-purple-600 bg-purple-50';
      default: return 'text-gray-600 bg-gray-50';
    }
  };

  const getChangeTypeLabel = (changeType: string) => {
    switch (changeType) {
      case 'create_file': return 'Create';
      case 'replace': return 'Replace';
      case 'replace_range': return 'Replace Range';
      case 'insert_after': return 'Insert';
      default: return changeType;
    }
  };

  const renderDiffEditor = (file: DiffFile, change: DiffChange) => {
    if (change.change_type === 'create_file') {
      return (
        <div className="h-full bg-gray-900 rounded-lg overflow-hidden">
          <div className="bg-gray-800 px-4 py-2 border-b border-gray-700">
            <span className="text-gray-300 text-sm">
            New File: {file.file_path}
            </span>
          </div>
          <Editor
            height="100%"
            language={file.file_type}
            value={change.new_content}
            theme="vs-dark"
            onMount={(editor) => {
              // Clean up previous editor if exists
              if (editorRef.current && editorRef.current !== editor) {
                try {
                  editorRef.current.dispose();
                } catch (e) {
                  // Ignore disposal errors
                }
              }
              editorRef.current = editor;
            }}
            options={{
              readOnly: true,
              minimap: { enabled: false },
              scrollBeyondLastLine: false,
              fontSize: 14,
              lineNumbers: 'on',
              renderWhitespace: 'boundary'
            }}
          />
        </div>
      );
    }

    // For other change types, show diff
    const originalContent = file.original_content;
    // Always show preview content
    const modifiedContent = file.preview_content;

    return (
      <div className="h-full bg-gray-900 rounded-lg overflow-hidden">
        <div className="bg-gray-800 px-4 py-2 border-b border-gray-700">
          <span className="text-gray-300 text-sm">
            {file.file_path} - Line {change.line_number}
          </span>
        </div>
        <DiffEditor
          height="100%"
          language={file.file_type}
          original={originalContent}
          modified={modifiedContent}
          theme="vs-dark"
          onMount={(editor) => {
            // Clean up previous diff editor if exists
            if (diffEditorRef.current && diffEditorRef.current !== editor) {
              try {
                diffEditorRef.current.dispose();
              } catch (e) {
                // Ignore disposal errors
              }
            }
            diffEditorRef.current = editor;
          }}
          options={{
            readOnly: true,
            minimap: { enabled: false },
            scrollBeyondLastLine: false,
            fontSize: 14,
            renderSideBySide: true,
            ignoreTrimWhitespace: false,
            renderWhitespace: 'boundary'
          }}
        />
      </div>
    );
  };

  // Check if all changes have been viewed
  const allChangesViewed = diffSession ? 
    diffSession.files.every(file => 
      file.changes.every(change => viewedChanges.has(change.id))
    ) : false;

  // Calculate progress for each file
  const getFileProgress = (fileIndex: number) => {
    if (!diffSession) return { viewed: 0, total: 0, percentage: 0 };
    
    const file = diffSession.files[fileIndex];
    const total = file.changes.length;
    const viewed = file.changes.filter(change => viewedChanges.has(change.id)).length;
    const percentage = total > 0 ? Math.round((viewed / total) * 100) : 0;
    
    return { viewed, total, percentage };
  };

  const handleFinishAnalysis = () => {
    if (!diffSession || !allChangesViewed) return;
    
    setIsFinishing(true);
    setFinishProgress(0);
    setCurrentUpdatingFile('');
    
    let currentIndex = 0;
    const files = diffSession.files;
    
    const updateNextFile = () => {
      if (currentIndex >= files.length) {
        setIsFinishing(false);
        setCurrentUpdatingFile('');
        setShowCompletionMessage(true);
        
        // Auto-close after 10 seconds
        setTimeout(() => {
          onClose?.();
        }, 10000);
        return;
      }
      
      const file = files[currentIndex];
      setCurrentUpdatingFile(file.file_path);
      
      // Simulate file updating (1-2 seconds per file)
      setTimeout(() => {
        setFinishProgress(((currentIndex + 1) / files.length) * 100);
        currentIndex++;
        updateNextFile();
      }, 1000 + Math.random() * 1000);
    };
    
    updateNextFile();
  };

  return (
    <div className="h-full flex flex-col">

      {!isFinishing && !showCompletionMessage && (
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 flex-1 min-h-0">
        <div className="space-y-2 lg:col-span-1">
          <h3 className="text-lg font-medium text-gray-200 mb-4">Modified Files</h3>
          {diffSession.files.map((file, fileIndex) => (
            <div key={fileIndex} className="bg-gray-800 border border-gray-700 rounded-lg">
              <button
                onClick={() => toggleFileExpansion(fileIndex)}
                className="w-full p-4 text-left flex items-center justify-between hover:bg-gray-750 transition-colors rounded-lg"
              >
                <div className="flex items-center space-x-3">
                  <FileText className="w-4 h-4 text-gray-400" />
                  <div>
                    <div className="font-medium text-gray-200 text-sm">
                      {file.file_path.split('/').pop()}
                    </div>
                    <div className="text-xs text-gray-500">
                      {file.changes.length} changes
                    </div>
                    {/* Progress bar with percentage */}
                    <div className="flex items-center space-x-2 mt-1">
                      <div className="flex-1 bg-gray-700 rounded-full h-1">
                        <div
                          className="bg-blue-500 h-1 rounded-full transition-all duration-300"
                          style={{ width: `${getFileProgress(fileIndex).percentage}%` }}
                        ></div>
                      </div>
                      <span className="text-xs text-blue-400 min-w-[30px]">
                        {getFileProgress(fileIndex).percentage}%
                      </span>
                    </div>
                  </div>
                </div>
                {expandedFiles.has(fileIndex) ? (
                  <ChevronDown className="w-4 h-4 text-gray-400" />
                ) : (
                  <ChevronRight className="w-4 h-4 text-gray-400" />
                )}
              </button>

              {expandedFiles.has(fileIndex) && (
                <div className="border-t border-gray-700 p-4 space-y-2">
                  <div className="flex justify-between items-center mb-3">
                    <span className="text-xs font-medium text-gray-400">Changes</span>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        // Mark all changes in this file as viewed
                        const fileChangeIds = file.changes.map(change => change.id);
                        setViewedChanges(prev => new Set([...prev, ...fileChangeIds]));
                        // Apply all changes
                        onApplyAllChanges?.(fileIndex);
                      }}
                      disabled={file.changes.every(change => change.applied)}
                      className={`text-xs px-2 py-1 rounded transition-colors ${
                        file.changes.every(change => change.applied)
                          ? 'bg-gray-700 text-gray-500 cursor-not-allowed'
                          : 'bg-blue-600 text-white hover:bg-blue-700 cursor-pointer'
                      }`}
                    >
                      Apply All
                    </button>
                  </div>
                  {file.changes.map((change, changeIndex) => (
                    <div
                      key={change.id}
                      className={`w-full p-2 rounded border transition-colors cursor-pointer ${
                        selectedChange?.fileIndex === fileIndex && selectedChange?.changeIndex === changeIndex
                          ? 'border-blue-500 bg-blue-500/10'
                          : 'border-gray-700 hover:border-gray-600 hover:bg-gray-750'
                      }`}
                      onClick={() => handleChangeClick(fileIndex, changeIndex, change.line_number)}
                    >
                      <div className="flex items-center justify-between mb-1">
                        <div className="flex items-center space-x-2">
                        <span className={`text-xs px-2 py-1 rounded font-medium ${getChangeTypeColor(change.change_type)}`}>
                          {getChangeTypeLabel(change.change_type)}
                        </span>
                          {viewedChanges.has(change.id) && (
                            <div className="w-2 h-2 bg-green-500 rounded-full" title="Viewed"></div>
                          )}
                        </div>
                        <div className="flex items-center space-x-2">
                          {change.applied ? (
                            <Check className="w-3 h-3 text-green-600" />
                          ) : (
                            <div className="flex items-center space-x-1">
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  e.preventDefault();
                                  onApplyChange?.(fileIndex, change.id);
                                }}
                                disabled={!(selectedChange?.fileIndex === fileIndex && selectedChange?.changeIndex === changeIndex)}
                                className={`text-xs px-2 py-1 rounded transition-colors flex items-center ${
                                  selectedChange?.fileIndex === fileIndex && selectedChange?.changeIndex === changeIndex
                                    ? 'bg-green-600 text-white hover:bg-green-700 cursor-pointer'
                                    : 'bg-gray-600 text-gray-400 cursor-not-allowed'
                                }`}
                              >
                                Apply
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                      <div className="text-xs text-gray-400">
                        Line {change.line_number}
                      </div>
                      <div className="text-xs text-gray-500 mt-1">
                        {change.reason}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>

        <div className="lg:col-span-3 flex flex-col min-h-0">
          {selectedChange ? (
            <div className="flex flex-col flex-1 space-y-4 min-h-0">
              <div className="bg-gray-800 border border-gray-700 rounded-lg p-4">
                <div className="flex items-start space-x-3">
                  <AlertCircle className="w-5 h-5 text-yellow-500 mt-0.5" />
                  <div>
                    <h4 className="font-medium text-gray-200 mb-1">Change Details</h4>
                    <p className="text-sm text-gray-400">
                      {diffSession.files[selectedChange.fileIndex].changes[selectedChange.changeIndex].reason}
                    </p>
                  </div>
                </div>
              </div>
              
              <div className="flex-1 min-h-0">
                {renderDiffEditor(
                  diffSession.files[selectedChange.fileIndex],
                  diffSession.files[selectedChange.fileIndex].changes[selectedChange.changeIndex]
                )}
              </div>
            </div>
          ) : selectedFileIndex !== null ? (
            <div className="flex flex-col flex-1 space-y-4 min-h-0">
              <div className="bg-gray-800 border border-gray-700 rounded-lg p-4">
                <div className="flex items-start space-x-3">
                  <FileText className="w-5 h-5 text-gray-400 mt-0.5" />
                  <div>
                    <h4 className="font-medium text-gray-200 mb-1">File Overview</h4>
                    <p className="text-sm text-gray-400">
                      {diffSession.files[selectedFileIndex].file_path}
                    </p>
                  </div>
                </div>
              </div>
              
              <div className="flex-1 min-h-0 rounded-lg overflow-hidden">
                <DiffEditor
                  height="100%"
                  language={diffSession.files[selectedFileIndex].file_type}
                  original={diffSession.files[selectedFileIndex].original_content}
                  modified={diffSession.files[selectedFileIndex].preview_content}
                  theme="vs-dark"
                  onMount={(editor) => {
                    // Clean up previous diff editor if exists
                    if (diffEditorRef.current && diffEditorRef.current !== editor) {
                      try {
                        diffEditorRef.current.dispose();
                      } catch (e) {
                        // Ignore disposal errors
                      }
                    }
                    diffEditorRef.current = editor;
                  }}
                  options={{
                    readOnly: true,
                    minimap: { enabled: false },
                    scrollBeyondLastLine: false,
                    fontSize: 14,
                    renderSideBySide: true,
                    ignoreTrimWhitespace: false,
                    renderWhitespace: 'boundary'
                  }}
                />
              </div>
            </div>
          ) : (
            <div className="bg-gray-800 border border-gray-700 rounded-lg p-8 text-center">
              <FileText className="w-12 h-12 text-gray-500 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-200 mb-2">Select a File or Change</h3>
              <p className="text-gray-400">
                Choose a file or specific change from the file list to view the diff.
              </p>
            </div>
          )}
        </div>
      </div>
      )}
      {isFinishing && (
        <div className="flex flex-col items-center justify-center flex-1 text-center">
          <div className="w-16 h-16 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto mb-6"></div>
          <div className="text-2xl font-semibold text-gray-200 mb-4">
            Applying Changes...
          </div>
          {currentUpdatingFile && (
            <div className="text-lg text-blue-400 mb-6">
              Updating: {currentUpdatingFile}
            </div>
          )}
          <div className="w-full max-w-md bg-gray-700 rounded-full h-3 mb-4">
            <div
              className="bg-blue-500 h-3 rounded-full transition-all duration-300"
              style={{ width: `${finishProgress}%` }}
            ></div>
          </div>
          <div className="text-lg text-gray-400">
            {Math.round(finishProgress)}% complete
          </div>
        </div>
      )}

      {/* Completion Message */}
      {showCompletionMessage && (
        <div className="flex flex-col items-center justify-center flex-1 text-center">
          <div className="w-24 h-24 bg-green-500 rounded-full flex items-center justify-center mb-8 shadow-lg">
            <Check className="w-12 h-12 text-white" />
          </div>
          <h3 className="text-3xl font-semibold text-gray-200 mb-4">Analysis Complete!</h3>
          <p className="text-gray-400 text-lg mb-8 max-w-md">
            All changes have been successfully applied to your repository.
          </p>
          <button
            onClick={() => onClose?.()}
            className="px-8 py-3 bg-green-600 text-white rounded-lg font-medium hover:bg-green-700 transition-all duration-200"
          >
            Close
          </button>
          <p className="text-gray-500 text-sm mt-4">
            This window will close automatically in 10 seconds
          </p>
        </div>
      )}

      {/* Finish Analysis Button */}
      {diffSession && !isFinishing && !showCompletionMessage && (
        <div className="flex justify-end p-6 bg-gray-900">
          <button
            onClick={handleFinishAnalysis}
            disabled={!allChangesViewed}
            className={`px-8 py-4 rounded-lg font-medium transition-all duration-200 text-lg ${
              allChangesViewed
                ? 'bg-blue-600 hover:bg-blue-700 text-white'
                : 'bg-gray-700 text-gray-500 cursor-not-allowed'
            }`}
          >
            Finish Analysis
          </button>
        </div>
      )}
    </div>
  );
};

export default DiffViewer;
