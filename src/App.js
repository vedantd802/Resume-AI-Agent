import React, { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import { 
  FaFileUpload, FaFileCsv, FaCog, FaRobot, FaCheckCircle, 
  FaClock, FaTimesCircle, FaSearch, FaDownload, FaTrash,
  FaChevronDown, FaChevronUp, FaFilter, FaSortAmountDown,
  FaCopy, FaChartBar, FaUsers, FaEnvelope, FaPhone, FaStar, FaHistory,
  FaSignOutAlt
} from 'react-icons/fa';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';

// Use relative URL for proxy support in development, fallback to localhost for direct access
const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:8002';

const COLORS = {
  blue: '#3b82f6',
  green: '#22c55e',
  yellow: '#eab308',
  red: '#ef4444',
  purple: '#8b5cf6',
  gray: '#6b7280'
};

function App() {
  const navigate = useNavigate();
  const [jobDescription, setJobDescription] = useState('');
  const [processingMode, setProcessingMode] = useState('files');
  const [uploadedFiles, setUploadedFiles] = useState([]);
  const [csvFile, setCsvFile] = useState(null);
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [batchSize, setBatchSize] = useState(3);
  const [enableParallel, setEnableParallel] = useState(true);
  const [maxFileSize, setMaxFileSize] = useState(200);
  const [showFilters, setShowFilters] = useState(false);
  const [sortByScore, setSortByScore] = useState(true);
  const [showShortlistedOnly, setShowShortlistedOnly] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [minScoreFilter, setMinScoreFilter] = useState(0);
  const [expandedCandidates, setExpandedCandidates] = useState({});
  const [activeTab, setActiveTab] = useState('upload');
  const [searchBy, setSearchBy] = useState('all'); // 'all', 'name', 'email', 'phone'
  const [showSearchClear, setShowSearchClear] = useState(false);
const [history, setHistory] = useState([]);
  const [resumeHistory, setResumeHistory] = useState([]);
  const [showHistory, setShowHistory] = useState(false);
  const [historyTab, setHistoryTab] = useState('jobDescriptions'); // 'jobDescriptions' or 'resumes'
  const [backendStatus, setBackendStatus] = useState({ connected: false, checked: false, error: null });

  // Check backend availability on mount
  useEffect(() => {
    checkBackendConnection();
  }, []);

  const checkBackendConnection = async () => {
    try {
      // Try to connect to the backend
      await axios.get(`${API_BASE_URL}/job-description`, { timeout: 5000 });
      setBackendStatus({ connected: true, checked: true, error: null });
} catch (error) {
      console.error('Backend connection error:', error);
      setBackendStatus({ connected: false, checked: true, error: 'Unable to connect to server' });
    }
  };

  useEffect(() => {
    if (backendStatus.connected) {
      loadJobDescription();
      loadResults();
    }
  }, [backendStatus.connected]);

  const loadJobDescription = async () => {
    try {
      const response = await axios.get(`${API_BASE_URL}/job-description`);
      if (response.data.jd_text) {
        setJobDescription(response.data.jd_text);
      }
    } catch (error) {
      console.error('Error loading job description:', error);
    }
  };

  const loadResults = async () => {
    try {
      const response = await axios.get(`${API_BASE_URL}/analysis`);
      if (response.data.results) {
        setResults(response.data.results);
      }
    } catch (error) {
      console.error('Error loading results:', error);
    }
  };

  // Fetch history (prompts/job descriptions) from the /job-description-history endpoint
  const fetchHistory = async () => {
    try {
      const response = await axios.get(`${API_BASE_URL}/job-description-history`);
      if (response.data.history) {
        setHistory(response.data.history);
      }
    } catch (error) {
      console.error('Error fetching history:', error);
    }
  };

// Handle history button click
  const handleHistoryClick = () => {
    fetchHistory();
    setShowHistory(true);
  };

  // Close history modal
  const handleCloseHistory = () => {
    setShowHistory(false);
  };

  // Handle logout
  const handleLogout = () => {
    if (window.confirm('Are you sure you want to sign out?')) {
      localStorage.removeItem('isAuthenticated');
      localStorage.removeItem('userEmail');
      navigate('/');
    }
  };

  const saveJobDescription = async () => {
    try {
      await axios.post(`${API_BASE_URL}/job-description`, { jd_text: jobDescription });
      alert('Job description saved successfully!');
    } catch (error) {
      console.error('Error saving job description:', error);
      alert('Error saving job description');
    }
  };

  const handleFileSelect = (e) => {
    const files = Array.from(e.target.files);
    setUploadedFiles(files);
  };

  const removeFile = (index) => {
    const newFiles = uploadedFiles.filter((_, idx) => idx !== index);
    setUploadedFiles(newFiles);
  };

  const handleCsvSelect = (e) => {
    const file = e.target.files[0];
    if (file) {
      setCsvFile(file);
    }
  };

  const processResumes = async () => {
    if (!jobDescription.trim()) {
      alert('Please enter a job description');
      return;
    }

    if (activeTab === 'upload' && uploadedFiles.length === 0) {
      alert('Please select resume files to upload');
      return;
    }

    if (activeTab === 'csv' && !csvFile) {
      alert('Please select a CSV file');
      return;
    }

    setLoading(true);
    setProgress(0);

    const formData = new FormData();
    formData.append('jd_text', jobDescription);
    formData.append('batch_size', batchSize);
    formData.append('enable_parallel', enableParallel);

    if (activeTab === 'upload') {
      uploadedFiles.forEach(file => {
        formData.append('files', file);
      });
    } else if (activeTab === 'csv') {
      formData.append('csv_file', csvFile);
    }

    try {
      const response = await axios.post(`${API_BASE_URL}/upload`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
        onUploadProgress: (progressEvent) => {
          const percentCompleted = Math.round((progressEvent.loaded * 100) / progressEvent.total);
          setProgress(percentCompleted);
        }
      });

      if (response.data.results) {
        setResults(response.data.results);
      }
      setProgress(100);
    } catch (error) {
      console.error('Error processing resumes:', error);
      alert('Error processing resumes. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const clearAllResults = async () => {
    if (!window.confirm('Are you sure you want to clear all results?')) return;
    
    try {
      await axios.delete(`${API_BASE_URL}/resumes/all`);
      setResults([]);
      alert('All results cleared!');
    } catch (error) {
      console.error('Error clearing results:', error);
    }
  };

  const downloadCSV = () => {
    const headers = ['Name', 'Email', 'Phone', 'Score', 'Overall Fit', 'Recommendation', 'Source'];
    const csvContent = [
      headers.join(','),
      ...filteredResults.map(r => [
        `"${r.Name || ''}"`,
        `"${(Array.isArray(r.Email) ? r.Email : r.Email ? [r.Email] : []).join('; ')}"`,
        `"${(Array.isArray(r.Phone) ? r.Phone : r.Phone ? [r.Phone] : []).join('; ')}"`,
        r.Score || 0,
        `"${r['Overall fit'] || ''}"`,
        `"${r.Recommendation || ''}"`,
        `"${r.Source || ''}"`
      ].join(','))
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'resume_results.csv';
    a.click();
  };

  const downloadJSON = () => {
    const jsonContent = JSON.stringify(filteredResults, null, 2);
    const blob = new Blob([jsonContent], { type: 'application/json' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'resume_results.json';
    a.click();
  };

  const toggleCandidateExpand = (index) => {
    setExpandedCandidates(prev => ({
      ...prev,
      [index]: !prev[index]
    }));
  };

  // Enhanced search filtering with searchBy option
  const filteredResults = results
    .filter(r => {
      if (showShortlistedOnly && r.Recommendation !== 'Advance to interview') return false;
      if (r.Score < minScoreFilter) return false;
      if (searchTerm) {
        const searchLower = searchTerm.toLowerCase();
        const name = (r.Name || '').toLowerCase();
        const email = (Array.isArray(r.Email) ? r.Email : r.Email ? [r.Email] : []).join(' ').toLowerCase();
        const phone = (Array.isArray(r.Phone) ? r.Phone : r.Phone ? [r.Phone] : []).join(' ').toLowerCase();
        
        // Search based on selected option
        let matchesSearch = false;
        switch (searchBy) {
          case 'name':
            matchesSearch = name.includes(searchLower);
            break;
          case 'email':
            matchesSearch = email.includes(searchLower);
            break;
          case 'phone':
            matchesSearch = phone.includes(searchLower);
            break;
          case 'all':
          default:
            matchesSearch = name.includes(searchLower) || email.includes(searchLower) || phone.includes(searchLower);
            break;
        }
        
        if (!matchesSearch) {
          return false;
        }
      }
      return true;
    })
    .sort((a, b) => sortByScore ? (b.Score || 0) - (a.Score || 0) : 0);

  // Handle search input change
  const handleSearchChange = (e) => {
    const value = e.target.value;
    setSearchTerm(value);
    setShowSearchClear(value.length > 0);
  };

  // Clear search
  const clearSearch = () => {
    setSearchTerm('');
    setShowSearchClear(false);
  };

  const metrics = {
    total: results.length,
    shortlisted: results.filter(r => r.Recommendation === 'Advance to interview').length,
    onHold: results.filter(r => r.Recommendation === 'Hold').length,
    rejected: results.filter(r => r.Recommendation === 'Reject').length,
    avgScore: results.length > 0 ? (results.reduce((sum, r) => sum + (r.Score || 0), 0) / results.length).toFixed(1) : 0
  };

  const scoreDistribution = [
    { name: '90-100%', value: results.filter(r => r.Score >= 90).length, color: COLORS.green },
    { name: '80-89%', value: results.filter(r => r.Score >= 80 && r.Score < 90).length, color: COLORS.blue },
    { name: '70-79%', value: results.filter(r => r.Score >= 70 && r.Score < 80).length, color: COLORS.purple },
    { name: '60-69%', value: results.filter(r => r.Score >= 60 && r.Score < 70).length, color: COLORS.yellow },
    { name: '<60%', value: results.filter(r => r.Score < 60).length, color: COLORS.red }
  ];

  const recommendationData = [
    { name: 'Shortlisted', value: metrics.shortlisted, color: COLORS.green },
    { name: 'On Hold', value: metrics.onHold, color: COLORS.yellow },
    { name: 'Rejected', value: metrics.rejected, color: COLORS.red }
  ];

  const getRecommendationBadge = (rec) => {
    const styles = {
      'Advance to interview': 'bg-green-100 text-green-800 border-green-200',
      'Hold': 'bg-yellow-100 text-yellow-800 border-yellow-200',
      'Reject': 'bg-red-100 text-red-800 border-red-200'
    };
    const icons = {
      'Advance to interview': <FaCheckCircle className="mr-1" />,
      'Hold': <FaClock className="mr-1" />,
      'Reject': <FaTimesCircle className="mr-1" />
    };
    return (
      <span className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium border ${styles[rec] || 'bg-gray-100 text-gray-800'}`}>
        {icons[rec]}
        {rec}
      </span>
    );
  };


  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50">
      <header className="bg-gradient-to-r from-blue-900 via-blue-800 to-blue-700 text-white py-8 px-6 shadow-xl">
        <div className="max-w-7xl mx-auto">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-4xl font-bold flex items-center gap-3">
                <FaFileUpload className="text-3xl" />
                AI Resume Screener
              </h1>
              <p className="mt-2 text-blue-100 text-lg">Intelligent Resume Screening & Candidate Analysis Tool</p>
            </div>
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2 bg-blue-900/50 px-4 py-2 rounded-lg">
                <FaRobot className="text-xl" />
                <span className="font-medium">Powered by Qwen 0.5B</span>
              </div>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          <aside className="lg:col-span-1">
            <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 sticky top-6">
              <h3 className="text-lg font-semibold text-gray-800 mb-4 flex items-center gap-2">
                <FaCog className="text-blue-600" />
                Configuration
              </h3>
              
              <div className="space-y-5">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Max File Size (MB)
                  </label>
                  <input
                    type="range"
                    min="50"
                    max="1000"
                    value={maxFileSize}
                    onChange={(e) => setMaxFileSize(Number(e.target.value))}
                    className="w-full"
                  />
                  <p className="text-xs text-gray-500 mt-1">{maxFileSize} MB per file</p>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Batch Size
                  </label>
                  <input
                    type="range"
                    min="1"
                    max="10"
                    value={batchSize}
                    onChange={(e) => setBatchSize(Number(e.target.value))}
                    className="w-full"
                  />
                  <p className="text-xs text-gray-500 mt-1">Process {batchSize} files at a time</p>
                </div>

                <div className="flex items-center justify-between">
                  <label className="text-sm font-medium text-gray-700">Parallel Processing</label>
                  <button
                    onClick={() => setEnableParallel(!enableParallel)}
                    className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                      enableParallel ? 'bg-blue-600' : 'bg-gray-300'
                    }`}
                  >
                    <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                      enableParallel ? 'translate-x-6' : 'translate-x-1'
                    }`} />
                  </button>
                </div>

                <div className="pt-4 border-t border-gray-100">
                  <div className="bg-blue-50 rounded-lg p-4">
                    <div className="flex items-center gap-2 text-blue-800 font-medium mb-2">
                      <FaRobot />
                      <span>AI Model</span>
                    </div>
                    <p className="text-sm text-blue-600">Using Qwen 0.5B model for intelligent analysis</p>
                  </div>
                </div>

                <div className="pt-4">
                  <button
                    onClick={handleHistoryClick}
                    className="w-full flex items-center justify-center gap-2 px-4 py-3 bg-gradient-to-r from-blue-600 to-blue-700 text-white rounded-lg hover:from-blue-700 hover:to-blue-800 transition-all shadow-md hover:shadow-lg"
                  >
                    <FaHistory className="text-lg" />
                    <span className="font-medium">History</span>
                  </button>
                </div>

                <div className="pt-4">
                  <button
                    onClick={handleLogout}
                    className="w-full flex items-center justify-center gap-2 px-4 py-3 bg-red-600 hover:bg-red-700 text-white rounded-lg transition-all shadow-md hover:shadow-lg"
                  >
                    <FaSignOutAlt className="text-lg" />
                    <span className="font-medium">Sign Out</span>
                  </button>
                </div>
              </div>
            </div>
          </aside>

          <div className="lg:col-span-3 space-y-6">
            <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
              <h2 className="text-xl font-semibold text-gray-800 mb-4">Job Description</h2>
              <textarea
                value={jobDescription}
                onChange={(e) => setJobDescription(e.target.value)}
                placeholder="Paste your job description here..."
                className="w-full h-48 px-4 py-3 rounded-lg border border-gray-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-100 outline-none transition-all resize-none"
              />
              <div className="flex justify-end mt-4">
                <button onClick={saveJobDescription} className="btn-primary flex items-center gap-2">
                  <FaCheckCircle />
                  Save Job Description
                </button>
              </div>
            </div>

            <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
              <div className="flex items-center gap-4 mb-6">
                <button
                  onClick={() => setActiveTab('upload')}
                  className={`px-4 py-2 rounded-lg font-medium transition-all ${
                    activeTab === 'upload' 
                      ? 'bg-blue-600 text-white' 
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  }`}
                >
                  <FaFileUpload className="inline mr-2" />
                  Upload Files
                </button>
                <button
                  onClick={() => setActiveTab('csv')}
                  className={`px-4 py-2 rounded-lg font-medium transition-all ${
                    activeTab === 'csv' 
                      ? 'bg-blue-600 text-white' 
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  }`}
                >
                  <FaFileCsv className="inline mr-2" />
                  Process CSV
                </button>
              </div>

              {activeTab === 'upload' && (
                <div className="border-2 border-dashed border-gray-300 rounded-xl p-8 text-center hover:border-blue-400 transition-colors">
                  <input
                    type="file"
                    multiple
                    accept=".pdf,.docx,.txt,.png,.jpg,.jpeg"
                    onChange={handleFileSelect}
                    className="hidden"
                    id="file-upload"
                  />
                  <label htmlFor="file-upload" className="cursor-pointer">
                    <FaFileUpload className="text-4xl text-gray-400 mx-auto mb-4" />
                    <p className="text-gray-600 font-medium">Click to upload resume files</p>
                    <p className="text-gray-400 text-sm mt-1">PDF, DOCX, PPTX, TXT, PNG, JPG, JPEG</p>
                  </label>
                  {uploadedFiles.length > 0 && (
                    <div className="mt-4 text-left">
                      <p className="text-sm text-gray-600 font-medium">{uploadedFiles.length} files selected</p>
                      <div className="mt-2 max-h-32 overflow-y-auto">
                        {uploadedFiles.map((file, idx) => (
                          <div key={idx} className="flex items-center justify-between text-xs text-gray-500 truncate py-1">
                            <span className="truncate flex-1 mr-2">{file.name}</span>
                            <button
                              onClick={() => removeFile(idx)}
                              className="text-red-500 hover:text-red-700 ml-2 flex-shrink-0"
                              title="Remove file"
                            >
                              <FaTimesCircle />
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {activeTab === 'csv' && (
                <div className="border-2 border-dashed border-gray-300 rounded-xl p-8 text-center hover:border-blue-400 transition-colors">
                  <input
                    type="file"
                    accept=".csv"
                    onChange={handleCsvSelect}
                    className="hidden"
                    id="csv-upload"
                  />
                  <label htmlFor="csv-upload" className="cursor-pointer">
                    <FaFileCsv className="text-4xl text-gray-400 mx-auto mb-4" />
                    <p className="text-gray-600 font-medium">Click to upload CSV file</p>
                    <p className="text-gray-400 text-sm mt-1">CSV file with resume data</p>
                  </label>
                  {csvFile && (
                    <div className="mt-4 p-3 bg-green-50 rounded-lg inline-block">
                      <p className="text-green-700 font-medium">{csvFile.name}</p>
                    </div>
                  )}
                </div>
              )}

              <div className="flex justify-center mt-6">
                <button
                  onClick={processResumes}
                  disabled={loading || !jobDescription.trim()}
                  className={`btn-primary text-lg px-8 py-3 flex items-center gap-2 ${
                    loading || !jobDescription.trim() ? 'opacity-50 cursor-not-allowed' : ''
                  }`}
                >
                  {loading ? (
                    <>
                      <div className="animate-spin rounded-full h-5 w-5 border-2 border-white border-t-transparent"></div>
                      Processing... {progress}%
                    </>
                  ) : (
                    <>
                      <FaRobot />
                      Start Processing
                    </>
                  )}
                </button>
              </div>

              {loading && (
                <div className="mt-4">
                  <div className="w-full bg-gray-200 rounded-full h-2">
                    <div 
                      className="bg-blue-600 h-2 rounded-full transition-all duration-300" 
                      style={{ width: `${progress}%` }}
                    ></div>
                  </div>
                </div>
              )}
            </div>

            {results.length > 0 && (
              <>
                <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
                  <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-5 text-center animate-fade-in">
                    <p className="text-3xl font-bold text-gray-800">{metrics.total}</p>
                    <p className="text-sm text-gray-500 mt-1">Total Candidates</p>
                  </div>
                  <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-5 text-center animate-fade-in stagger-1">
                    <p className="text-3xl font-bold text-green-600">{metrics.shortlisted}</p>
                    <p className="text-sm text-gray-500 mt-1">Shortlisted</p>
                  </div>
                  <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-5 text-center animate-fade-in stagger-2">
                    <p className="text-3xl font-bold text-yellow-600">{metrics.onHold}</p>
                    <p className="text-sm text-gray-500 mt-1">On Hold</p>
                  </div>
                  <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-5 text-center animate-fade-in stagger-3">
                    <p className="text-3xl font-bold text-red-600">{metrics.rejected}</p>
                    <p className="text-sm text-gray-500 mt-1">Rejected</p>
                  </div>
                  <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-5 text-center animate-fade-in stagger-4">
                    <p className="text-3xl font-bold text-blue-600">{metrics.avgScore}%</p>
                    <p className="text-sm text-gray-500 mt-1">Avg Score</p>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
                    <h3 className="text-lg font-semibold text-gray-800 mb-4 flex items-center gap-2">
                      <FaChartBar className="text-blue-600" />
                      Score Distribution
                    </h3>
                    <ResponsiveContainer width="100%" height={200}>
                      <BarChart data={scoreDistribution}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                        <YAxis />
                        <Tooltip />
                        <Bar dataKey="value" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>

                  <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
                    <h3 className="text-lg font-semibold text-gray-800 mb-4 flex items-center gap-2">
                      <FaUsers className="text-blue-600" />
                      Recommendation Breakdown
                    </h3>
                    <ResponsiveContainer width="100%" height={200}>
                      <PieChart>
                        <Pie
                          data={recommendationData}
                          cx="50%"
                          cy="50%"
                          innerRadius={50}
                          outerRadius={80}
                          paddingAngle={5}
                          dataKey="value"
                          label={({ name, value }) => `${name}: ${value}`}
                        >
                          {recommendationData.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={entry.color} />
                          ))}
                        </Pie>
                        <Tooltip />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
                  <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
                    <h3 className="text-xl font-semibold text-gray-800">Candidate Results</h3>
                    
                    <div className="flex flex-wrap items-center gap-3">
                      <div className="relative">
                        <FaSearch className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
                        <input
                          type="text"
                          placeholder="Search by name or email..."
                          value={searchTerm}
                          onChange={(e) => setSearchTerm(e.target.value)}
                          className="pl-10 pr-4 py-2 rounded-lg border border-gray-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-100 outline-none"
                        />
                      </div>

                      <label className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={showShortlistedOnly}
                          onChange={(e) => setShowShortlistedOnly(e.target.checked)}
                          className="rounded text-blue-600 focus:ring-blue-500"
                        />
                        <span className="text-sm text-gray-700">Shortlisted Only</span>
                      </label>

                      <label className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={sortByScore}
                          onChange={(e) => setSortByScore(e.target.checked)}
                          className="rounded text-blue-600 focus:ring-blue-500"
                        />
                        <span className="text-sm text-gray-700">Sort by Score</span>
                      </label>

                      <input
                        type="range"
                        min="0"
                        max="100"
                        value={minScoreFilter}
                        onChange={(e) => setMinScoreFilter(Number(e.target.value))}
                        className="w-24"
                      />
                      <span className="text-sm text-gray-500">Min: {minScoreFilter}</span>

                      <button onClick={downloadCSV} className="btn-secondary flex items-center gap-1">
                        <FaDownload />
                        CSV
                      </button>

                      <button onClick={downloadJSON} className="btn-secondary flex items-center gap-1">
                        <FaDownload />
                        JSON
                      </button>

                      <button onClick={clearAllResults} className="btn-secondary flex items-center gap-1 text-red-600 hover:bg-red-50">
                        <FaTrash />
                        Clear
                      </button>
                    </div>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead>
                        <tr className="border-b border-gray-200">
                          <th className="text-left py-3 px-4 text-sm font-semibold text-gray-600">Name</th>
                          <th className="text-left py-3 px-4 text-sm font-semibold text-gray-600">Contact</th>
                          <th className="text-left py-3 px-4 text-sm font-semibold text-gray-600">Score</th>
                          <th className="text-left py-3 px-4 text-sm font-semibold text-gray-600">Recommendation</th>
                          <th className="text-left py-3 px-4 text-sm font-semibold text-gray-600">Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {filteredResults.map((result, idx) => (
                          <React.Fragment key={idx}>
                            <tr className="border-b border-gray-100 hover:bg-gray-50 transition-colors">
                              <td className="py-3 px-4">
                                <div className="font-medium text-gray-800">{result.Name || 'N/A'}</div>
                                <div className="text-xs text-gray-500">{result.Source}</div>
                              </td>
                              <td className="py-3 px-4">
                                <div className="flex items-center gap-2 text-sm text-gray-600">
                                  <FaEnvelope />
                                  {(Array.isArray(result.Email) ? result.Email : result.Email ? [result.Email] : []).join(', ') || 'N/A'}
                                </div>
                                <div className="flex items-center gap-2 text-sm text-gray-500 mt-1">
                                  <FaPhone />
                                  {(Array.isArray(result.Phone) ? result.Phone : result.Phone ? [result.Phone] : []).join(', ') || 'N/A'}
                                </div>
                              </td>
                              <td className="py-3 px-4">
                                <div className="flex items-center gap-2">
                                  <div className="w-16 bg-gray-200 rounded-full h-2">
                                    <div 
                                      className={`h-2 rounded-full ${
                                        result.Score >= 70 ? 'bg-green-500' : 
                                        result.Score >= 50 ? 'bg-yellow-500' : 'bg-red-500'
                                      }`}
                                      style={{ width: `${result.Score || 0}%` }}
                                    ></div>
                                  </div>
                                  <span className="font-medium text-gray-700">{result.Score || 0}%</span>
                                </div>
                              </td>
                              <td className="py-3 px-4">
                                {getRecommendationBadge(result.Recommendation)}
                              </td>
                              <td className="py-3 px-4">
                                <button
                                  onClick={() => toggleCandidateExpand(idx)}
                                  className="text-blue-600 hover:text-blue-800 font-medium text-sm flex items-center gap-1"
                                >
                                  {expandedCandidates[idx] ? (
                                    <>Less <FaChevronUp /></>
                                  ) : (
                                    <>More <FaChevronDown /></>
                                  )}
                                </button>
                              </td>
                            </tr>
                            {expandedCandidates[idx] && (
                              <tr>
                                <td colSpan="5" className="bg-gray-50 p-4">
                                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <div>
                                      <h4 className="font-semibold text-gray-800 mb-2 flex items-center gap-2">
                                        <FaStar className="text-yellow-500" />
                                        Strengths
                                      </h4>
                                      <ul className="space-y-1">
                                        {(result.Summary?.strengths || []).map((s, i) => (
                                          <li key={i} className="text-sm text-gray-600 flex items-start gap-2">
                                            <span className="text-green-500 mt-1">•</span>
                                            {s}
                                          </li>
                                        ))}
                                      </ul>
                                      
                                      <h4 className="font-semibold text-gray-800 mt-4 mb-2 flex items-center gap-2">
                                        <FaChartBar className="text-blue-500" />
                                        Key Evidence
                                      </h4>
                                      <ul className="space-y-1">
                                        {(result.Summary?.evidence || []).map((e, i) => (
                                          <li key={i} className="text-sm text-gray-600 flex items-start gap-2">
                                            <span className="text-blue-500 mt-1">•</span>
                                            {e}
                                          </li>
                                        ))}
                                      </ul>
                                    </div>
                                    
                                    <div>
                                      <h4 className="font-semibold text-gray-800 mb-2 flex items-center gap-2">
                                        <FaTimesCircle className="text-red-500" />
                                        Gaps / Concerns
                                      </h4>
                                      <ul className="space-y-1">
                                        {(result.Summary?.gaps || []).map((g, i) => (
                                          <li key={i} className="text-sm text-gray-600 flex items-start gap-2">
                                            <span className="text-red-500 mt-1">•</span>
                                            {g}
                                          </li>
                                        ))}
                                      </ul>
                                      
                                      <h4 className="font-semibold text-gray-800 mt-4 mb-2">Overall Fit</h4>
                                      <p className="text-sm text-gray-600">{result['Overall fit'] || 'N/A'}</p>
                                      
                                      <h4 className="font-semibold text-gray-800 mt-4 mb-2">Rationale</h4>
                                      <p className="text-sm text-gray-600">{result.Rationale || 'N/A'}</p>
                                    </div>
                                  </div>
                                </td>
                              </tr>
                            )}
                          </React.Fragment>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {filteredResults.length === 0 && (
                    <div className="text-center py-12 text-gray-500">
                      No candidates match your filters
                    </div>
                  )}
                </div>
              </>
            )}

            {/* History Modal - Shows Prompts (Job Descriptions) */}
            {showHistory && (
              <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
                <div className="bg-white rounded-xl shadow-2xl w-full max-w-4xl max-h-[80vh] overflow-hidden">
                  <div className="flex items-center justify-between p-6 border-b border-gray-200">
                    <h2 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
                      <FaHistory className="text-blue-600" />
                      Prompt History
                    </h2>
                    <button
                      onClick={handleCloseHistory}
                      className="text-gray-500 hover:text-gray-700 transition-colors"
                    >
                      <FaTimesCircle className="text-2xl" />
                    </button>
                  </div>
                  
                  <div className="p-6 overflow-y-auto max-h-[60vh]">
                    {history.length === 0 ? (
                      <div className="text-center py-12 text-gray-500">
                        <FaHistory className="text-6xl mx-auto mb-4 text-gray-300" />
                        <p className="text-lg">No prompts found</p>
                        <p className="text-sm mt-2">Save job descriptions to see them here</p>
                      </div>
                    ) : (
                      <div className="space-y-4">
                        <div className="flex items-center justify-between mb-4">
                          <p className="text-gray-600">
                            Total prompts: <span className="font-bold text-blue-600">{history.length}</span>
                          </p>
                        </div>
                        
                        <div className="space-y-4">
                          {history.map((prompt, idx) => (
                            <div key={idx} className="border border-gray-200 rounded-lg p-4 hover:bg-gray-50 transition-colors">
                              <div className="flex items-center justify-between mb-2">
                                <span className="text-sm font-medium text-blue-600">Prompt #{prompt.id || idx + 1}</span>
                                <span className="text-xs text-gray-500">
                                  {prompt.timestamp ? new Date(prompt.timestamp).toLocaleString() : 'Unknown time'}
                                </span>
                              </div>
                              <div className="text-sm text-gray-700 bg-gray-50 p-3 rounded-lg max-h-32 overflow-y-auto">
                                {prompt.jd_text || prompt.preview || 'No content available'}
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                  
                  <div className="p-6 border-t border-gray-200 bg-gray-50">
                    <div className="flex justify-end">
                      <button
                        onClick={handleCloseHistory}
                        className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                      >
                        Close
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
export default App;
