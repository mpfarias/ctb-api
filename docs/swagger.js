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
