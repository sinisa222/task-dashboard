import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { PlusIcon } from '@heroicons/react/24/outline';

import { TaskProvider } from './context/TaskContext';
import { TagProvider } from './context/TagContext';
import { ListProvider } from './context/ListContext';
import { HermesAgentProvider } from './features/hermes/context/HermesAgentContext';

import GlobalTaskForm from './features/tasks/components/GlobalTaskForm';
import TaskBoard from './features/lists/components/TaskBoard';
import HermesAgent from './features/hermes/components/HermesAgent';
import PdfFiller from './features/pdfFiller/components/PdfFiller';

function App() {
  const [showInput, setShowInput] = useState(false);
  const [activeTab, setActiveTab] = useState('tasks');

  return (
    <TaskProvider>
      <TagProvider>
        <ListProvider>
          <HermesAgentProvider>
            <div className="App min-h-screen bg-gradient-to-br from-primary-50 to-secondary-50 flex flex-col items-center py-12 px-4" data-testid="app">
              <div className="w-full max-w-6xl">
                <div className="mb-6 flex gap-2" data-testid="app-tabs">
                  <button
                    type="button"
                    className={`px-4 py-2 rounded-xl text-sm font-medium transition-colors ${activeTab === 'tasks' ? 'bg-white shadow-soft text-primary-600' : 'text-neutral-500 hover:text-neutral-700'}`}
                    onClick={() => setActiveTab('tasks')}
                    data-testid="tab-tasks"
                  >
                    Task Dashboard
                  </button>
                  <button
                    type="button"
                    className={`px-4 py-2 rounded-xl text-sm font-medium transition-colors ${activeTab === 'hermes' ? 'bg-white shadow-soft text-primary-600' : 'text-neutral-500 hover:text-neutral-700'}`}
                    onClick={() => setActiveTab('hermes')}
                    data-testid="tab-hermes"
                  >
                    Hermes Agent
                  </button>
                  <button
                    type="button"
                    className={`px-4 py-2 rounded-xl text-sm font-medium transition-colors ${activeTab === 'pdf' ? 'bg-white shadow-soft text-primary-600' : 'text-neutral-500 hover:text-neutral-700'}`}
                    onClick={() => setActiveTab('pdf')}
                    data-testid="tab-pdf"
                  >
                    PDF Ausfüllen
                  </button>
                </div>

                {activeTab === 'tasks' ? (
                  <>
                    <motion.div
                      className="mb-6 bg-white rounded-2xl shadow-soft p-6"
                      initial={{ opacity: 0, y: -20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.5 }}
                      data-testid="app-header"
                    >
                      <div className="flex justify-between items-center mb-6">
                        <h1 className="text-3xl font-bold text-neutral-800 tracking-tight">Task Dashboard</h1>
                        {/* Stats will be displayed from TaskContext */}
                      </div>

                      <AnimatePresence>
                        {showInput ? (
                          <motion.div
                            initial={{ opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: 'auto' }}
                            exit={{ opacity: 0, height: 0 }}
                            className="overflow-hidden"
                            data-testid="task-form-container"
                          >
                            <GlobalTaskForm onCancel={() => setShowInput(false)} />
                          </motion.div>
                        ) : (
                          <motion.button
                            className="flex items-center justify-center w-full py-3 px-4 bg-primary-500 hover:bg-primary-600 text-white rounded-xl font-medium transition-colors"
                            onClick={() => setShowInput(true)}
                            whileTap={{ scale: 0.97 }}
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            data-testid="show-task-form-button"
                          >
                            <PlusIcon className="h-5 w-5 mr-2" />
                            Add New Task
                          </motion.button>
                        )}
                      </AnimatePresence>
                    </motion.div>

                    {/* The TaskBoard component now manages all task lists */}
                    <TaskBoard />
                  </>
                ) : activeTab === 'hermes' ? (
                  <HermesAgent />
                ) : (
                  <PdfFiller />
                )}
              </div>
            </div>
          </HermesAgentProvider>
        </ListProvider>
      </TagProvider>
    </TaskProvider>
  );
}

export default App;
