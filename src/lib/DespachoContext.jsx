import React, { createContext, useContext, useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';

const DespachoContext = createContext(null);

export function DespachoProvider({ children }) {
  const [user, setUser] = useState(null);

  useEffect(() => {
    base44.auth.me().then(setUser).catch(() => {});
  }, []);

  return (
    <DespachoContext.Provider value={{ user }}>
      {children}
    </DespachoContext.Provider>
  );
}

export function useDespacho() {
  return useContext(DespachoContext);
}