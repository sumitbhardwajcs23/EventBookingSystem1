import { createContext, useCallback, useContext, useState, type ReactNode } from 'react';

const STORAGE_KEY = 'stagepass_city';

interface CityContextValue {
  selectedCity: string;
  setSelectedCity: (city: string) => void;
  clearCity: () => void;
}

const CityContext = createContext<CityContextValue | null>(null);

function readStoredCity(): string {
  try {
    return sessionStorage.getItem(STORAGE_KEY) ?? '';
  } catch {
    return '';
  }
}

export function CityProvider({ children }: { children: ReactNode }) {
  const [selectedCity, setSelectedCityState] = useState<string>(() => readStoredCity());

  const setSelectedCity = useCallback((city: string) => {
    const trimmed = city.trim();
    setSelectedCityState(trimmed);
    try {
      if (trimmed) {
        sessionStorage.setItem(STORAGE_KEY, trimmed);
      } else {
        sessionStorage.removeItem(STORAGE_KEY);
      }
    } catch {
      // Ignore storage failures in restricted contexts
    }
  }, []);

  const clearCity = useCallback(() => {
    setSelectedCity('');
  }, [setSelectedCity]);

  return (
    <CityContext.Provider value={{ selectedCity, setSelectedCity, clearCity }}>
      {children}
    </CityContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useCity(): CityContextValue {
  const ctx = useContext(CityContext);
  if (!ctx) {
    throw new Error('useCity must be used inside CityProvider');
  }
  return ctx;
}
