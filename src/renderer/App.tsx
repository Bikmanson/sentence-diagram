import { HashRouter, Route, Routes } from 'react-router-dom';
import { LanguageProvider } from './i18n/i18n';
import { DiagramListPage } from './pages/DiagramListPage';
import { DiagramEditorPage } from './pages/DiagramEditorPage';

export function App() {
  return (
    <LanguageProvider>
      <HashRouter>
        <Routes>
          <Route path="/" element={<DiagramListPage />} />
          <Route path="/diagram/:id" element={<DiagramEditorPage />} />
        </Routes>
      </HashRouter>
    </LanguageProvider>
  );
}
