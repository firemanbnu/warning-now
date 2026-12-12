import { useState, useEffect, useCallback, useRef } from 'react';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { calcularDistancia } from '@/lib/geoUtils';

// Usados só se a base ainda não foi configurada em Cadastros > Configuração
const BASE_PADRAO = { latitude: -26.881567, longitude: -48.650492, raio_metros: 100 };
// GPS em ambiente fechado costuma errar bastante; até esta margem a imprecisão conta a favor
const MARGEM_PRECISAO_MAX = 150;

export function useGeoValidacao() {
  const [posicao, setPosicao] = useState(null); // { latitude, longitude, precisao }
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState(null);
  const watchId = useRef(null);
  const temPosicao = useRef(false);

  // Base e raio vêm da Configuração (mesmo cadastro da aba Configuração)
  const { data: config, isLoading: carregandoConfig } = useQuery({
    queryKey: ['configuracao', 'coordenadas_base'],
    queryFn: async () => {
      const lista = await base44.entities.Configuracao.filter({ chave: 'coordenadas_base' });
      return lista?.[0] || null;
    },
    staleTime: 60000,
  });

  const iniciar = useCallback(() => {
    if (!navigator.geolocation) {
      setErro('Geolocalização não suportada neste aparelho.');
      setCarregando(false);
      return;
    }
    if (watchId.current != null) navigator.geolocation.clearWatch(watchId.current);
    setCarregando(true);
    setErro(null);
    // Acompanha a posição: a primeira leitura costuma ser imprecisa e melhora em segundos
    watchId.current = navigator.geolocation.watchPosition(
      (pos) => {
        setPosicao({
          latitude: pos.coords.latitude,
          longitude: pos.coords.longitude,
          precisao: pos.coords.accuracy || 0,
        });
        temPosicao.current = true;
        setErro(null);
        setCarregando(false);
      },
      (err) => {
        const msg = err.code === 1
          ? 'Permissão de localização negada. Libere a localização para este site no navegador.'
          : err.code === 3
            ? 'Não foi possível obter a localização a tempo. Toque em "Tentar novamente".'
            : 'Localização indisponível. Verifique se o GPS/localização está ligado.';
        if (!temPosicao.current) setErro(msg);
        setCarregando(false);
      },
      { enableHighAccuracy: true, timeout: 20000, maximumAge: 15000 }
    );
  }, []);

  useEffect(() => {
    iniciar();
    return () => {
      if (watchId.current != null) navigator.geolocation.clearWatch(watchId.current);
    };
  }, [iniciar]);

  const lat = Number(config?.latitude);
  const lon = Number(config?.longitude);
  const base = Number.isFinite(lat) && Number.isFinite(lon) && (lat || lon)
    ? { latitude: lat, longitude: lon, raio_metros: Number(config?.raio_metros) || BASE_PADRAO.raio_metros }
    : BASE_PADRAO;

  let distancia = null;
  let validado = false;
  if (posicao) {
    distancia = calcularDistancia(posicao.latitude, posicao.longitude, base.latitude, base.longitude);
    const margem = Math.min(posicao.precisao, MARGEM_PRECISAO_MAX);
    validado = distancia - margem <= base.raio_metros;
  }

  return {
    distancia,
    validado,
    carregando: carregando || carregandoConfig,
    erro,
    raio: base.raio_metros,
    precisao: posicao?.precisao ?? null,
    tentarNovamente: iniciar,
  };
}
