import fs from 'fs/promises'
import path from 'path'
import { fileURLToPath } from 'url'
import NodeCache from 'node-cache'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)
const dataPath = path.join(__dirname, '../data/infracoes.json')

const cache = new NodeCache({ stdTTL: 300 })

export const getInfracoes = async (req, res) => {
  const cached = cache.get('infracoes')
  if (cached) {
    console.log('✅ Resposta enviada do cache')
    return res.json(cached)
  }

  try {
    const data = await fs.readFile(dataPath, 'utf-8')
    const infracoes = JSON.parse(data)

    cache.set('infracoes', infracoes)
    console.log('📦 Dados salvos no cache')

    res.json(infracoes)
  } catch (err) {
    console.error('Erro ao carregar infrações:', err)
    res.status(500).json({ erro: 'Erro ao carregar as infrações' })
  }
}

export const getInfracaoPorArtigo = async (req, res) => {
  const { artigo } = req.params

  try {
    const data = await fs.readFile(dataPath, 'utf-8')
    const infracoes = JSON.parse(data)
    const infracao = infracoes.find(i => String(i.artigo) === String(artigo))

    if (!infracao) {
      return res.status(404).json({ mensagem: 'Infração não encontrada' })
    }

    res.json(infracao)
  } catch (err) {
    console.error('Erro ao buscar artigo:', err)
    res.status(500).json({ erro: 'Erro ao buscar artigo' })
  }
}


// The legacy scalar may identify a different offense. Only audit-backed codes
// are indexed; absence from this index does not establish legal invalidity.
export function buildVerifiedIndex(infracoes, audit) {
  const rows = new Map()
  for (const article of infracoes) {
    for (const row of article.incisos || [article]) {
      const key = JSON.stringify([String(article.artigo), row.inciso ?? null])
      if (rows.has(key)) throw new Error('Duplicate article/subdivision')
      rows.set(key, { artigo: article.artigo, ...row })
    }
  }
  const index = {}
  for (const proof of audit.records) {
    const row = rows.get(JSON.stringify([String(proof.artigo), proof.inciso ?? null]))
    const evidence = proof.verificacao_codigo_mbft
    const preexisting = proof.verificacao_codigo_preexistente_mbft
    let entries = []
    if (evidence?.atual) {
      if (row?.codigo !== evidence.atual) throw new Error('Scalar audit mismatch')
      const {atual, fonte, pagina_pdf, amparo, vigencia_ficha_desde} = evidence
      entries = [{codigo: atual, fonte, pagina_pdf, amparo, ...(vigencia_ficha_desde ? {vigencia_ficha_desde} : {})}]
    } else if (evidence?.codigos) {
      if (row?.codigo_status !== 'legado_nao_validado' ||
          row.codigo !== row.codigo_legado ||
          JSON.stringify(row.codigos_enquadramento) !== JSON.stringify(evidence.codigos)) throw new Error('Split audit mismatch')
      entries = evidence.codigos
    } else if (preexisting) {
      if (row?.codigo !== preexisting.codigo) throw new Error('Preexisting audit mismatch')
      entries = [preexisting]
    }
    for (const entry of entries) {
      if (!/^\d{3}-\d{2}$/.test(entry.codigo) || !entry.fonte?.startsWith('https://www.gov.br/') ||
          Object.hasOwn(index, entry.codigo)) throw new Error('Invalid or duplicated verified code')
      index[entry.codigo] = {
        codigo_enquadramento: entry.codigo,
        artigo: row.artigo,
        inciso: row.inciso ?? null,
        enquadramento: entry,
        infracao: row,
        escopo_verificacao: entry.penalidade_verificada
          ? 'Código, natureza, multa e pontos nominais da ficha revisados. Use enquadramento.penalidade_verificada para esses campos; infracao contém valores legados agregados. Aplicabilidade, medidas administrativas e demais condições não certificadas.'
          : 'Mapeamento do enquadramento revisado; não certifica integralmente penalidades ou medidas administrativas.'
      }
    }
  }
  return index
}

export const getInfracaoPorCodigo = async (req, res) => {
  const input = req.params.codigo
  if (!/^\d{3}-?\d{2}$/.test(input)) return res.status(400).json({ mensagem: 'Formato de código inválido (ex.: 617-33 ou 61733).' })
  const codigo = input.length === 5 ? input.slice(0,3)+'-'+input.slice(3) : input
  try {
    let index = cache.get('verifiedCodeIndex')
    if (!index) {
      const [data, audit] = await Promise.all([
        fs.readFile(dataPath, 'utf8').then(JSON.parse),
        fs.readFile(path.join(__dirname, '../docs/auditoria-enquadramentos-2026-12-19.json'), 'utf8').then(JSON.parse)
      ])
      index = buildVerifiedIndex(data, audit)
      cache.set('verifiedCodeIndex', index)
    }
    if (!Object.hasOwn(index,codigo)) return res.status(404).json({ mensagem: 'Código não encontrado no conjunto de enquadramentos verificados. Consulte o MBFT vigente.' })
    return res.json(index[codigo])
  } catch (err) {
    console.error('Erro ao consultar código verificado:', err.message)
    return res.status(500).json({ erro: 'Índice de enquadramentos indisponível.' })
  }
}
