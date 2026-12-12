// Frase falada quando o botão não tem arquivo de áudio (voz sintetizada do aparelho).
// Siglas escritas separadas para a voz soletrar.
const FALAS = {
  GERAL: 'Acionamento geral',
  CRS: 'Acionamento C R S',
  Visita: 'Visita',
  Teste_Inicio: 'Início de teste',
  Teste_Fim: 'Fim de teste',
  Comando_Cancelado: 'Comando cancelado',

  Condutor_CCI_F2: 'Condutor C C I F dois',
  Condutor_F3: 'Condutor F três',
  Condutor_Reserva_Tecnica: 'Condutor reserva técnica',
  Condutor_CRS: 'Condutor C R S',
  Condutor_SME: 'Condutor S M E',

  Equipagem_F2: 'Equipagem F dois',
  Equipagem_F3: 'Equipagem F três',
  Equipagem_Reserva_Tecnica: 'Equipagem reserva técnica',
  Equipagem_CRS: 'Equipagem C R S',
  Equipagem_SME: 'Equipagem S M E',
  Operador_Central_Faisca: 'Operador Central Faísca',
  Todas_Equipagens: 'Todas as equipagens',

  Chefe_Equipe: 'Chefe de equipe',
  Lider_Resgate: 'Líder de resgate',
  Gerente_Secao: 'Gerente de seção',
  Instrucao: 'Instrução',
  Atividade_Fisica: 'Atividade física',
  J4: 'J quatro',
  BDS: 'B D S',
  Troca_Turno: 'Troca de turno',

  Sala_Instrucao: 'Sala de instrução',
  Patio_Viaturas: 'Pátio de viaturas',
  Patio_Manobras: 'Pátio de manobras',
  Academia: 'Academia',
  Sala_Chefe_Equipe: 'Sala do chefe de equipe',
  Sala_Gerencia: 'Sala de gerência',
};

export function falaDoBotao(id) {
  return FALAS[id] || String(id).replace(/_/g, ' ');
}
