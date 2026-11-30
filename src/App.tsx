/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AwaazProvider } from './context/AwaazContext';
import { WelcomePage } from './pages/WelcomePage';
import { LoginPage } from './pages/LoginPage';
import { HomePage } from './pages/HomePage';
import { SpeakRequirementPage } from './pages/SpeakRequirementPage';
import { FormsCatalogPage } from './pages/FormsCatalogPage';
import { PhysicalReaderPage } from './pages/PhysicalReaderPage';
import { ChooseMethodPage } from './pages/ChooseMethodPage';
import { GuidedFillingPage } from './pages/GuidedFillingPage';
import { VaultPage } from './pages/VaultPage';
import { DocumentsPage } from './pages/DocumentsPage';
import { ReviewSubmitPage } from './pages/ReviewSubmitPage';
import { HelpPage, MyFormsPage, ProfilePage } from './pages/SecondaryPages';

export default function App() {
  return (
    <AwaazProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<WelcomePage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/home" element={<HomePage />} />
          <Route path="/speak" element={<SpeakRequirementPage />} />
          <Route path="/forms" element={<FormsCatalogPage />} />
          <Route path="/reader" element={<PhysicalReaderPage />} />
          <Route path="/choose-method" element={<ChooseMethodPage />} />
          <Route path="/assistant" element={<GuidedFillingPage />} />
          <Route path="/vault" element={<VaultPage />} />
          <Route path="/documents" element={<DocumentsPage />} />
          <Route path="/review" element={<ReviewSubmitPage />} />
          <Route path="/my-forms" element={<MyFormsPage />} />
          <Route path="/help" element={<HelpPage />} />
          <Route path="/profile" element={<ProfilePage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AwaazProvider>
  );
}
