'use client';

import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  CountryRegionConfig,
  DistanceUnit,
  getCountryByCode,
} from '@/lib/regions/config';
import { SupportedLocale } from '@/lib/i18n/dictionaries';
import { trackEvent } from '@/lib/analytics/events';

interface RegionContextValue {
  country: CountryRegionConfig;
  homeCountryCode: string;
  language: SupportedLocale;
  distanceUnit: DistanceUnit;
  modalOpen: boolean;
  setModalOpen: (open: boolean) => void;
  selectCountry: (code: string) => void;
  setLanguage: (lang: SupportedLocale) => void;
  setDistanceUnit: (unit: DistanceUnit) => void;
}

const RegionContext = createContext<RegionContextValue | null>(null);

const STORAGE_KEY = 'babbal_region_prefs_v1';

export function RegionProvider({ children }: { children: React.ReactNode }) {
  const [countryCode, setCountryCode] = useState<string>('NP');
  const [homeCountryCode, setHomeCountryCode] = useState<string>('NP');
  const [language, setLanguageState] = useState<SupportedLocale>('en');
  const [distanceUnit, setDistanceUnitState] = useState<DistanceUnit>('km');
  const [modalOpen, setModalOpen] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed.countryCode) setCountryCode(parsed.countryCode);
        if (parsed.homeCountryCode) setHomeCountryCode(parsed.homeCountryCode);
        if (parsed.language === 'en' || parsed.language === 'ne') setLanguageState(parsed.language);
        if (parsed.distanceUnit === 'km' || parsed.distanceUnit === 'mi') {
          setDistanceUnitState(parsed.distanceUnit);
        }
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  function persist(next: {
    countryCode: string;
    homeCountryCode: string;
    language: SupportedLocale;
    distanceUnit: DistanceUnit;
  }) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  }

  function selectCountry(code: string) {
    const cfg = getCountryByCode(code);
    setCountryCode(cfg.code);
    // Keep user's language independent (do not silently overwrite language!)
    setDistanceUnitState(cfg.defaultDistanceUnit);
    persist({
      countryCode: cfg.code,
      homeCountryCode,
      language,
      distanceUnit: cfg.defaultDistanceUnit,
    });
    trackEvent('country_selected', { countryCode: cfg.code, regionGroup: cfg.regionGroup });
  }

  function setLanguage(lang: SupportedLocale) {
    setLanguageState(lang);
    persist({ countryCode, homeCountryCode, language: lang, distanceUnit });
    trackEvent('language_changed', { language: lang });
  }

  function setDistanceUnit(unit: DistanceUnit) {
    setDistanceUnitState(unit);
    persist({ countryCode, homeCountryCode, language, distanceUnit: unit });
  }

  const country = getCountryByCode(countryCode);

  return (
    <RegionContext.Provider
      value={{
        country,
        homeCountryCode,
        language,
        distanceUnit,
        modalOpen,
        setModalOpen,
        selectCountry,
        setLanguage,
        setDistanceUnit,
      }}
    >
      {children}
    </RegionContext.Provider>
  );
}

export function useRegion(): RegionContextValue {
  const ctx = useContext(RegionContext);
  if (!ctx) {
    const fallback = getCountryByCode('NP');
    return {
      country: fallback,
      homeCountryCode: 'NP',
      language: 'en',
      distanceUnit: 'km',
      modalOpen: false,
      setModalOpen: () => {},
      selectCountry: () => {},
      setLanguage: () => {},
      setDistanceUnit: () => {},
    };
  }
  return ctx;
}
