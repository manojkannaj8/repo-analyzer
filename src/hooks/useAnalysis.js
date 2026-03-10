import { useReducer, useCallback } from 'react';

const initialState = {
  status: 'idle', // idle | loading | success | error
  progressStep: 0, // 0: Fetching repo, 1: Parsing files, 2: Analysis, 3: Sorting
  data: null,
  error: null,
};

function analysisReducer(state, action) {
  switch (action.type) {
    case 'START':
      return { ...initialState, status: 'loading', progressStep: 0 };
    case 'PROGRESS':
      return { ...state, progressStep: action.payload };
    case 'SUCCESS':
      return { ...state, status: 'success', data: action.payload };
    case 'ERROR':
      return { ...state, status: 'error', error: action.payload };
    case 'RESET':
      return initialState;
    default:
      return state;
  }
}

export function useAnalysis() {
  const [state, dispatch] = useReducer(analysisReducer, initialState);

  const analyzeRepo = useCallback(async (repo_url, github_token) => {
    dispatch({ type: 'START' });

    // Simulate progress steps since the backend is a single endpoint
    // In a real streaming API this would map to events
    const progressInterval = setInterval(() => {
      dispatch({ type: 'PROGRESS', payload: 1 });
      setTimeout(() => dispatch({ type: 'PROGRESS', payload: 2 }), 1000);
      setTimeout(() => dispatch({ type: 'PROGRESS', payload: 3 }), 2000);
    }, 500);

    try {
      const response = await fetch('http://localhost:8000/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ repo_url, github_token }),
      });

      clearInterval(progressInterval);

      if (!response.ok) {
        let errStr = 'Failed to analyze repository';
        try {
          const errData = await response.json();
          if (errData.detail) errStr = typeof errData.detail === 'string' ? errData.detail : JSON.stringify(errData.detail);
          
          if (response.status === 404) errStr = errData.detail || "Repository not found or is private (try adding a token).";
          if (response.status === 403) errStr = errData.detail || "API rate limit exceeded. Please wait or add a GitHub token.";
          if (response.status === 400 && !errData.detail) errStr = "Invalid GitHub repository URL.";
        } catch(e) {
          if (response.status === 404) errStr = "Repository not found or is private (try adding a token).";
          if (response.status === 403) errStr = "API rate limit exceeded. Please wait or add a GitHub token.";
        }
        throw new Error(errStr);
      }

      const data = await response.json();
      dispatch({ type: 'SUCCESS', payload: data });
    } catch (error) {
      clearInterval(progressInterval);
      dispatch({ type: 'ERROR', payload: error.message || 'Unknown error occurred' });
    }
  }, []);

  return { ...state, analyzeRepo, resetAnalysis: () => dispatch({ type: 'RESET' }) };
}
