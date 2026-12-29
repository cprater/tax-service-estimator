import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { Provider } from 'react-redux'
import { BrowserRouter, Routes, Route } from 'react-router-dom'
import { ThemeProvider, CssBaseline } from '@mui/material'
import './index.css'
import App from './App.tsx'
import { theme } from './theme/theme.ts'
import { Layout } from './components/layout/Layout.tsx'
import { AboutPage } from './pages/AboutPage.tsx'
import { WhatsNewPage } from './pages/WhatsNewPage.tsx'
import { BrandReviewPage } from './pages/BrandReviewPage.tsx'
import { store } from './store/store'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Provider store={store}>
      <ThemeProvider theme={theme}>
        <CssBaseline />
        <BrowserRouter>
          <Routes>
            <Route path="/brand-review" element={<BrandReviewPage />} />
            <Route element={<Layout />}>
              <Route path="/" element={<App />} />
              <Route path="/about" element={<AboutPage />} />
              <Route path="/whats-new" element={<WhatsNewPage />} />
            </Route>
          </Routes>
        </BrowserRouter>
      </ThemeProvider>
    </Provider>
  </StrictMode>,
)
