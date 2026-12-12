import { createClientFromRequest } from 'npm:@base44/sdk@0.8.31';

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);

    // Cria comando remoto para Troca de Turno
    // RemotoListener na Máquina Principal irá executar automaticamente
    await base44.asServiceRole.entities.ComandoRemoto.create({
      tipo: 'Troca_de_Turno',
      enviado_por: 'SISTEMA_AUTOMÁTICO',
      status: 'pendente',
      maquina_alvo_email: 'BROADCAST',
    });

    return Response.json({ success: true, message: 'Troca de Turno acionada automaticamente' });
  } catch (error) {
    console.error('[triggerTrocaDeTurno] Erro:', error);
    return Response.json({ error: error.message }, { status: 500 });
  }
});