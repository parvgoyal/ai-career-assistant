import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider } from './context/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';
import Layout from './components/Layout';
import LoginPage from './pages/LoginPage';
import SignupPage from './pages/SignupPage';
import DashboardPage from './pages/DashboardPage';
import AddJobPage from './pages/AddJobPage';
import AIToolsPage from './pages/AIToolsPage';
import KanbanPage from './pages/KanbanPage';

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Toaster
          position="top-right"
          toastOptions={{
            style: { background: '#1a1d27', color: '#e2e8f0', border: '1px solid #2e3148' },
            success: { iconTheme: { primary: '#22c55e', secondary: '#1a1d27' } },
            error: { iconTheme: { primary: '#ef4444', secondary: '#1a1d27' } },
          }}
        />
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/signup" element={<SignupPage />} />
          <Route path="/" element={<ProtectedRoute><Layout /></ProtectedRoute>}>
            <Route index element={<DashboardPage />} />
            <Route path="add-job" element={<AddJobPage />} />
            <Route path="kanban" element={<KanbanPage />} />
            <Route path="ai-tools" element={<AIToolsPage />} />
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
