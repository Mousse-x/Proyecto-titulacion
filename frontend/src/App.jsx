import {
  createBrowserRouter, createRoutesFromElements, RouterProvider, Route, Navigate, Outlet,
} from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { FeedbackProvider } from './context/FeedbackContext';
import { EvaluationProvider } from './context/EvaluationContext';
import { UnsavedChangesProvider } from './context/UnsavedChangesContext';
import { PreferencesProvider } from './context/PreferencesContext';
import ProtectedRoute from './routes/ProtectedRoute';
import DashboardLayout from './layouts/DashboardLayout';
import GlobalTooltip from './components/common/GlobalTooltip';

// Auth
import Login         from './pages/auth/Login';
import ResetPassword from './pages/auth/ResetPassword';

// Admin pages
import AdminDashboard     from './pages/admin/AdminDashboard';
import UsersPage          from './pages/admin/UsersPage';
import UniversitiesPage   from './pages/admin/UniversitiesPage';
import IndicatorsPage     from './pages/admin/IndicatorsCatalogPage';
import WeightingsPage     from './pages/admin/IntegratedWeightingsPage';
import RankingsPage       from './pages/admin/RankingsPage';
import ReportsPage        from './pages/admin/ReportsPage';
import AuditPage          from './pages/admin/AuditPage';
import DocumentsAdminPage from './pages/admin/DocumentsAdminPage';
import ValidationPage     from './pages/admin/ValidationPage';
import FeedbackPage       from './pages/admin/FeedbackPage';

// University pages
import UnivDashboard    from './pages/university/UnivDashboard';
import DocumentsPage    from './pages/university/DocumentsPage';

// Auditor pages
import AuditorDashboard      from './pages/auditor/AuditorDashboard';
import ComparativesPage      from './pages/auditor/ComparativesPage';
import TransparencyIndexPage from './pages/auditor/TransparencyIndexPage';
import DocumentsAuditorPage  from './pages/auditor/DocumentsAuditorPage';

// Ayuda
import HelpPage from './pages/HelpPage';

const AuditorRankingsPage = () => <RankingsPage />;

function WithLayout({ children }) {
  return <DashboardLayout>{children}</DashboardLayout>;
}

/*
 * Router de datos: permite bloquear la navegación cuando hay cambios sin guardar (H5.3).
 * Los proveedores que usan el router (evaluación en curso, cambios sin guardar) viven
 * dentro de RootLayout.
 */
function RootLayout() {
  return (
    <UnsavedChangesProvider>
      <EvaluationProvider>
        <Outlet />
      </EvaluationProvider>
    </UnsavedChangesProvider>
  );
}

const router = createBrowserRouter(createRoutesFromElements(
  <Route element={<RootLayout />}>
          {/* Public */}
          <Route path="/login"                 element={<Login />} />
          <Route path="/reset-password/:token" element={<ResetPassword />} />
          <Route path="/"                      element={<Navigate to="/login" replace />} />

          {/* System Admin — role 1 */}
          <Route path="/admin/dashboard"    element={<ProtectedRoute allowedRoles={[1]}><WithLayout><AdminDashboard /></WithLayout></ProtectedRoute>} />
          <Route path="/admin/users"        element={<ProtectedRoute allowedRoles={[1]}><WithLayout><UsersPage /></WithLayout></ProtectedRoute>} />
          <Route path="/admin/universities" element={<ProtectedRoute allowedRoles={[1]}><WithLayout><UniversitiesPage /></WithLayout></ProtectedRoute>} />
          <Route path="/admin/indicators"   element={<ProtectedRoute allowedRoles={[1]}><WithLayout><IndicatorsPage /></WithLayout></ProtectedRoute>} />
          <Route path="/admin/weightings"   element={<ProtectedRoute allowedRoles={[1]}><WithLayout><WeightingsPage /></WithLayout></ProtectedRoute>} />
          <Route path="/admin/rankings"     element={<ProtectedRoute allowedRoles={[1]}><WithLayout><RankingsPage /></WithLayout></ProtectedRoute>} />
          <Route path="/admin/reports"      element={<ProtectedRoute allowedRoles={[1]}><WithLayout><ReportsPage /></WithLayout></ProtectedRoute>} />
          <Route path="/admin/audit"        element={<ProtectedRoute allowedRoles={[1]}><WithLayout><AuditPage /></WithLayout></ProtectedRoute>} />
          <Route path="/admin/feedback"     element={<ProtectedRoute allowedRoles={[1]}><WithLayout><FeedbackPage /></WithLayout></ProtectedRoute>} />
          <Route path="/admin/documents"    element={<ProtectedRoute allowedRoles={[1]}><WithLayout><DocumentsAdminPage /></WithLayout></ProtectedRoute>} />
          <Route path="/admin/validation"   element={<ProtectedRoute allowedRoles={[1]}><WithLayout><ValidationPage /></WithLayout></ProtectedRoute>} />

          {/* University Admin — roles 2, 3 */}
          <Route path="/university/dashboard"    element={<ProtectedRoute allowedRoles={[2,3]}><WithLayout><UnivDashboard /></WithLayout></ProtectedRoute>} />
          <Route path="/university/universities" element={<ProtectedRoute allowedRoles={[2,3]}><WithLayout><UniversitiesPage /></WithLayout></ProtectedRoute>} />
          <Route path="/university/index"        element={<ProtectedRoute allowedRoles={[2,3]}><WithLayout><TransparencyIndexPage /></WithLayout></ProtectedRoute>} />
          <Route path="/university/comparatives" element={<ProtectedRoute allowedRoles={[2,3]}><WithLayout><ComparativesPage /></WithLayout></ProtectedRoute>} />
          <Route path="/university/rankings"     element={<ProtectedRoute allowedRoles={[2,3]}><WithLayout><RankingsPage /></WithLayout></ProtectedRoute>} />
          <Route path="/university/reports"      element={<ProtectedRoute allowedRoles={[2,3]}><WithLayout><ReportsPage /></WithLayout></ProtectedRoute>} />
          <Route path="/university/documents"    element={<ProtectedRoute allowedRoles={[2,3]}><WithLayout><DocumentsPage /></WithLayout></ProtectedRoute>} />
          <Route path="/university/feedback"     element={<ProtectedRoute allowedRoles={[2,3]}><WithLayout><FeedbackPage defaultType="transparency" lockType /></WithLayout></ProtectedRoute>} />
          <Route path="/university/observations" element={<Navigate to="/university/validation" replace />} />
          <Route path="/university/validation"   element={<ProtectedRoute allowedRoles={[2,3]}><WithLayout><ValidationPage /></WithLayout></ProtectedRoute>} />

          {/* Auditor — role 4 */}
          <Route path="/auditor/dashboard"    element={<ProtectedRoute allowedRoles={[4]}><WithLayout><AuditorDashboard /></WithLayout></ProtectedRoute>} />
          <Route path="/auditor/index"        element={<ProtectedRoute allowedRoles={[4]}><WithLayout><TransparencyIndexPage /></WithLayout></ProtectedRoute>} />
          <Route path="/auditor/comparatives" element={<ProtectedRoute allowedRoles={[4]}><WithLayout><ComparativesPage /></WithLayout></ProtectedRoute>} />
          <Route path="/auditor/rankings"     element={<ProtectedRoute allowedRoles={[4]}><WithLayout><AuditorRankingsPage /></WithLayout></ProtectedRoute>} />
          <Route path="/auditor/reports"      element={<ProtectedRoute allowedRoles={[4]}><WithLayout><ReportsPage /></WithLayout></ProtectedRoute>} />
          <Route path="/auditor/documents"    element={<ProtectedRoute allowedRoles={[4]}><WithLayout><DocumentsAuditorPage /></WithLayout></ProtectedRoute>} />
          <Route path="/auditor/indicators"   element={<ProtectedRoute allowedRoles={[4]}><WithLayout><IndicatorsPage readOnly /></WithLayout></ProtectedRoute>} />
          <Route path="/auditor/validation"   element={<ProtectedRoute allowedRoles={[4]}><WithLayout><ValidationPage readOnly /></WithLayout></ProtectedRoute>} />

          {/* Centro de ayuda — todos los perfiles */}
          <Route path="/ayuda" element={<ProtectedRoute><WithLayout><HelpPage /></WithLayout></ProtectedRoute>} />

          {/* Catch-all */}
          <Route path="*" element={<Navigate to="/login" replace />} />
  </Route>
));

export default function App() {
  return (
    <AuthProvider>
      <PreferencesProvider>
        <FeedbackProvider>
          <RouterProvider router={router} />
          <GlobalTooltip />
        </FeedbackProvider>
      </PreferencesProvider>
    </AuthProvider>
  );
}
