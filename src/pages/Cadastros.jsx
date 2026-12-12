import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { base44 } from '@/api/base44Client';
import { useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, Music, Users, ShieldCheck, MapPin } from 'lucide-react';
import PullToRefresh from '@/components/ui/PullToRefresh';
import ClockHeader from '@/components/soundboard/ClockHeader';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import TabSons from '@/components/admin/TabSons';
import TabEfetivo from '@/components/admin/TabEfetivo';
import TabUsuarios from '@/components/admin/TabUsuarios';
import TabConfiguracao from '@/components/admin/TabConfiguracao';

export default function Cadastros() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const handleRefresh = async () => {
    await queryClient.invalidateQueries();
  };

  useEffect(() => {
    base44.auth.me().then((u) => {
      setUser(u);
      setLoading(false);
      if (u?.role !== 'admin') navigate('/');
    }).catch(() => navigate('/'));
  }, [navigate]);

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <ClockHeader />
      <PullToRefresh onRefresh={handleRefresh}>
      <div className="flex-1 overflow-auto p-4 space-y-5 max-w-2xl mx-auto w-full" data-scroll>

        <div className="flex items-center gap-3">
          <button
            onClick={() => navigate('/')}
            className="p-2 rounded-lg bg-secondary hover:bg-secondary/80 border border-border transition-all"
          >
            <ArrowLeft className="w-5 h-5 text-foreground" />
          </button>
          <div>
            <h2 className="text-lg font-bold text-foreground">Área de Administração</h2>
            <p className="text-xs text-muted-foreground">Logado como {user?.full_name || user?.email}</p>
          </div>
        </div>

        <Tabs defaultValue="sons" className="w-full">
          <TabsList className="w-full bg-secondary grid grid-cols-4">
            <TabsTrigger value="sons" className="gap-1.5 text-xs">
              <Music className="w-3.5 h-3.5" /> Áudios
            </TabsTrigger>
            <TabsTrigger value="efetivo" className="gap-1.5 text-xs">
              <Users className="w-3.5 h-3.5" /> Efetivo
            </TabsTrigger>
            <TabsTrigger value="usuarios" className="gap-1.5 text-xs">
              <ShieldCheck className="w-3.5 h-3.5" /> Usuários
            </TabsTrigger>
            <TabsTrigger value="configuracao" className="gap-1.5 text-xs">
              <MapPin className="w-3.5 h-3.5" /> Base
            </TabsTrigger>
          </TabsList>

          <TabsContent value="sons" className="mt-4">
            <TabSons />
          </TabsContent>

          <TabsContent value="efetivo" className="mt-4">
            <TabEfetivo />
          </TabsContent>

          <TabsContent value="usuarios" className="mt-4">
            <TabUsuarios currentUser={user} />
          </TabsContent>

          <TabsContent value="configuracao" className="mt-4">
            <TabConfiguracao />
          </TabsContent>
        </Tabs>
      </div>
      </PullToRefresh>
    </div>
  );
}