import { useMemo, useState } from 'react';
import { ArrowLeft, FileText, MapPin, Search, Plus, RefreshCw } from 'lucide-react';
import DocumentViewer from '../Common/DocumentViewer';
import { useProjects } from '../../hooks/useProjects';
import { Project } from '../../types';

export default function ProjectsPage() {
  const { projects, loading, error, refreshProjects } = useProjects();
  const [selectedProject, setSelectedProject] = useState<Project | null>(null);
  const [docViewer, setDocViewer] = useState<{ title: string; content: string } | null>(null);
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q || !projects) return projects || [];
    return projects.filter((p) => 
      p.id.toLowerCase().includes(q) || 
      p.accountId.toLowerCase().includes(q) || 
      (p.country && p.country.toLowerCase().includes(q))
    );
  }, [projects, query]);

  // Show loading state
  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-nee-50 via-nee-100 to-nee-200">
        <div className="bg-nee-50 border-b border-nee-100">
          <div className="max-w-7xl mx-auto px-6 py-8">
            <h1 className="text-3xl font-bold text-nee-900">Projects</h1>
            <p className="text-nee-700 mt-1">Loading carbon credit projects...</p>
          </div>
        </div>
        <div className="max-w-7xl mx-auto px-6 py-10">
          <div className="flex items-center justify-center py-20">
            <div className="text-center">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-nee-600 mx-auto mb-4"></div>
              <p className="text-nee-700">Loading projects...</p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Show error state
  if (error) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-nee-50 via-nee-100 to-nee-200">
        <div className="bg-nee-50 border-b border-nee-100">
          <div className="max-w-7xl mx-auto px-6 py-8">
            <h1 className="text-3xl font-bold text-nee-900">Projects</h1>
            <p className="text-nee-700 mt-1">Error loading projects</p>
          </div>
        </div>
        <div className="max-w-7xl mx-auto px-6 py-10">
          <div className="text-center py-20">
            <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-4 max-w-md mx-auto">
              <strong className="font-bold">Error: </strong>
              <span className="block sm:inline">{error}</span>
            </div>
            <button
              onClick={refreshProjects}
              className="bg-nee-600 hover:bg-nee-700 text-white font-bold py-2 px-4 rounded transition-colors inline-flex items-center"
            >
              <RefreshCw className="w-4 h-4 mr-2" />
              Retry
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (selectedProject) {
    return (
      <div className="min-h-screen bg-nee-50 py-8 px-6">
        <div className="max-w-4xl mx-auto">
          <button onClick={() => setSelectedProject(null)} className="text-nee-600 mb-6 inline-flex items-center">
            <ArrowLeft className="w-4 h-4 mr-2" /> Back to projects
          </button>

          <div className="bg-white p-6 rounded-xl shadow-lg">
            <div className="flex items-start justify-between">
              <div>
                <h2 className="text-2xl font-semibold text-nee-900">{selectedProject.id}</h2>
                <p className="text-sm text-gray-600 mt-1">Account: {selectedProject.accountId} • {selectedProject.country}</p>
              </div>
              <div className="text-right">
                <p className="text-sm text-gray-500">Credits Issued</p>
                <p className="text-xl font-bold text-nee-700">{selectedProject.creditsIssued.toLocaleString()}</p>
              </div>
            </div>

            <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="bg-nee-50 p-4 rounded-lg">
                <h3 className="font-medium mb-2">Overview</h3>
                <p className="text-sm text-gray-600">{selectedProject.metadata.summary || 'No summary available.'}</p>
              </div>

              <div className="bg-nee-50 p-4 rounded-lg">
                <h3 className="font-medium mb-2">Location</h3>
                <div className="flex items-center text-sm text-gray-600">
                  <MapPin className="w-4 h-4 mr-2 text-nee-600" />
                  <span>{selectedProject.metadata.location || selectedProject.country || 'Unknown'}</span>
                </div>
              </div>
            </div>

            <div className="mt-6">
              <h3 className="font-medium mb-3">Documentation</h3>
              <div className="space-y-2">
                {selectedProject.metadata.documentation.map((doc, idx) => (
                  <div key={idx} className="flex items-center justify-between p-3 bg-white border rounded">
                    <div className="flex items-center space-x-3">
                      <FileText className="w-5 h-5 text-nee-600" />
                      <div className="text-sm text-gray-700 cursor-pointer" onClick={() => setDocViewer({ title: `${selectedProject.id} • ${doc}`, content: doc })}>{doc}</div>
                    </div>
                    <button onClick={() => setDocViewer({ title: `${selectedProject.id} • ${doc}`, content: doc })} className="text-sm text-nee-600 hover:text-nee-700">Open</button>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {docViewer && <DocumentViewer title={docViewer.title} content={docViewer.content} open={true} onClose={() => setDocViewer(null)} />}
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-nee-50 via-nee-100 to-nee-200">
      <div className="bg-nee-50 border-b border-nee-100">
        <div className="max-w-7xl mx-auto px-6 py-8">
          <h1 className="text-3xl font-bold text-nee-900">Projects</h1>
          <p className="text-nee-700 mt-1">Manage carbon credit projects and verification processes</p>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-6 py-10">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center space-x-3">
            <div className="relative">
              <div className="absolute inset-y-0 left-3 flex items-center pointer-events-none text-nee-500"><Search className="w-4 h-4" /></div>
              <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search by id, account or country" className="pl-10 pr-4 py-2 rounded-lg border border-nee-200 bg-white text-sm shadow-sm w-80" />
            </div>
            <div className="text-sm text-gray-600">Showing <span className="font-medium text-nee-700">{filtered.length}</span> of {projects?.length || 0}</div>
          </div>
          <div className="flex items-center space-x-3">
            <button
              onClick={refreshProjects}
              className="inline-flex items-center px-3 py-2 border border-nee-300 rounded-md text-sm font-medium text-nee-700 bg-white hover:bg-nee-50 transition-colors"
            >
              <RefreshCw className="w-4 h-4 mr-2" />
              Refresh
            </button>
            <button
              onClick={() => {
                // TODO: Implement create project modal
                console.log('Create project clicked');
              }}
              className="inline-flex items-center px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-nee-600 hover:bg-nee-700 transition-colors"
            >
              <Plus className="w-4 h-4 mr-2" />
              New Project
            </button>
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="text-center py-20">
            <div className="mx-auto flex items-center justify-center h-12 w-12 rounded-full bg-nee-100 mb-4">
              <FileText className="h-6 w-6 text-nee-600" />
            </div>
            <h3 className="mt-2 text-sm font-medium text-gray-900">No projects found</h3>
            <p className="mt-1 text-sm text-gray-500">
              {query ? 'Try adjusting your search criteria.' : 'Get started by creating your first project.'}
            </p>
            {!query && (
              <div className="mt-6">
                <button
                  onClick={() => {
                    // TODO: Implement create project modal
                    console.log('Create project clicked');
                  }}
                  className="inline-flex items-center px-4 py-2 border border-transparent shadow-sm text-sm font-medium rounded-md text-white bg-nee-600 hover:bg-nee-700"
                >
                  <Plus className="w-4 h-4 mr-2" />
                  New Project
                </button>
              </div>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {filtered.map((p) => (
            <div key={p.id} className="bg-white rounded-xl shadow hover:shadow-lg transition-shadow p-5">
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="text-lg font-semibold text-nee-900">{p.id}</h3>
                  <p className="text-sm text-gray-600 mt-1">{p.accountId} • {p.country}</p>
                </div>
                <div className="text-right">
                  <p className="text-sm text-gray-500">Credits</p>
                  <p className="text-lg font-bold text-nee-700">{p.creditsIssued.toLocaleString()}</p>
                </div>
              </div>

              <p className="text-sm text-gray-600 mt-4 line-clamp-3">{p.metadata.summary || 'No summary available for this project.'}</p>

              <div className="mt-4 flex items-center justify-between">
                <div className="flex items-center space-x-3 text-sm">
                  <button onClick={() => setSelectedProject(p)} className="text-nee-600 hover:text-nee-700">Details</button>
                  <span className="text-gray-300">|</span>
                  <button onClick={() => setDocViewer({ title: `${p.id} • Docs`, content: p.metadata.documentation.join('\n') })} className="text-nee-600 hover:text-nee-700">Docs</button>
                </div>
                <div className="flex items-center text-sm text-gray-500">
                  <MapPin className="w-4 h-4 mr-2 text-nee-400" />
                  <span>{p.metadata.location || p.country || '—'}</span>
                </div>
              </div>
            </div>
            ))}
          </div>
        )}

        {docViewer && <DocumentViewer title={docViewer.title} content={docViewer.content} open={true} onClose={() => setDocViewer(null)} />}
      </div>
    </div>
  );
}