import { useState, useEffect } from 'react';

const BASE_LAT = -26.881567;
const BASE_LON = -48.650492;
const RAIO_METROS = 30; // raio de validação

function haversine(lat1, lon1, lat2, lon2) {
  const R = 6371000; // metros
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
    Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

export function useGeoValidacao() {
  const [distancia, setDistancia] = useState(null);
  const [validado, setValidado] = useState(false);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState(null);

  useEffect(() => {
    const verificar = async () => {
      try {
        if (!navigator.geolocation) {
          setErro('Geolocalização não suportada');
          setCarregando(false);
          return;
        }

        const posicao = await new Promise((resolve, reject) => {
          navigator.geolocation.getCurrentPosition(
            resolve,
            reject,
            { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
          );
        });

        const { latitude, longitude } = posicao.coords;
        const dist = haversine(latitude, longitude, BASE_LAT, BASE_LON);
        
        setDistancia(dist);
        setValidado(dist <= RAIO_METROS);
        setErro(null);
      } catch (err) {
        setErro(err.message || 'Permissão negada');
        setValidado(false);
      } finally {
        setCarregando(false);
      }
    };

    verificar();
  }, []);

  return { distancia, validado, carregando, erro };
}