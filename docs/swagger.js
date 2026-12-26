export const swaggerSpec = {
  "openapi": "3.0.0",
  "info": {
    "title": "API - Infrações do CTB",
    "version": "1.0.0",
    "description": "Consulta pública de infrações do Código de Trânsito Brasileiro"
  },
  "servers": [
    {
      "url": "https://ctb-api.onrender.com",
      "description": "Servidor local"
    }
  ],
  "paths": {
    "/infracoes": {
      "get": {
        "summary": "Lista todas as infrações",
        "responses": {
          "200": {
            "description": "Lista de infrações"
          }
        }
      }
    },
    "/infracoes/codigo/{codigo}": {
      "get": {
        "summary": "Consulta somente códigos de enquadramento verificados no MBFT",
        "description": "O resultado diferencia o código confirmado do registro legado. Quando presente, enquadramento.penalidade_verificada contém multa e pontos nominais da ficha; infracao mantém valores legados. Subdivisões adicionais podem conter campo subdivisao e registro próprio. O catálogo auditado ainda é parcial.",
        "parameters": [{"in":"path","name":"codigo","required":true,"schema":{"type":"string"},"example":"617-33"}],
        "responses": {
          "200": {"description":"Enquadramento verificado com fonte e registro relacionado"},
          "400": {"description":"Formato inválido"},
          "404": {"description":"Código ausente no conjunto auditado (não significa inexistência legal)"},
          "500": {"description":"Índice indisponível"}
        }
      }
    },
    "/infracoes/{artigo}": {
      "get": {
        "summary": "Retorna uma infração específica por artigo",
        "parameters": [
          {
            "in": "path",
            "name": "artigo",
            "required": true,
            "schema": {
              "type": "string"
            }
          }
        ],
        "responses": {
          "200": {
            "description": "Infração encontrada"
          },
          "404": {
            "description": "Infração não encontrada"
          }
        }
      }
    }
  },
  "components": {},
  "tags": []
}
