import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@/styles/index.css';
import { IotSimulatorPage } from '@features/iot-simulator/ui/IotSimulatorPage';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <IotSimulatorPage />
  </StrictMode>
);
