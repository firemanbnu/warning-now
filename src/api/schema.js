// Entidade do app → tabela e colunas na Neon.
export const ENTITIES = {
  "User": {
    "table": "profiles",
    "columns": [
      "id",
      "created_date",
      "updated_date",
      "created_by",
      "email",
      "full_name",
      "role",
      "is_maquina_principal",
      "is_supervisor"
    ]
  },
  "Cadastro_Efetivo": {
    "table": "cadastro_efetivo",
    "columns": [
      "id",
      "created_date",
      "updated_date",
      "created_by",
      "nome_militar",
      "status_ativo"
    ]
  },
  "Sons_Sistema": {
    "table": "sons_sistema",
    "columns": [
      "id",
      "created_date",
      "updated_date",
      "created_by",
      "identificador_botao",
      "arquivo_audio"
    ]
  },
  "Configuracao": {
    "table": "configuracao",
    "columns": [
      "id",
      "created_date",
      "updated_date",
      "created_by",
      "chave",
      "latitude",
      "longitude",
      "raio_metros"
    ]
  },
  "ComandoRemoto": {
    "table": "comando_remoto",
    "columns": [
      "id",
      "created_date",
      "updated_date",
      "created_by",
      "tipo",
      "texto_tts",
      "enviado_por",
      "status",
      "maquina_alvo_email"
    ]
  },
  "Historico_Acionamentos": {
    "table": "historico_acionamentos",
    "columns": [
      "id",
      "created_date",
      "updated_date",
      "created_by",
      "tipo_comando",
      "usuario_email",
      "usuario_nome",
      "is_supervisor",
      "data_hora",
      "texto_tts"
    ]
  }
};
