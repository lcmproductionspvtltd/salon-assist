import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from './router';
import App from './App';
import { AppProvider } from './context/AppContext';
import './styles/app.css';

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter>
      <AppProvider>
        <App />
      </AppProvider>
    </BrowserRouter>
  </React.StrictMode>,
);
