import assert from 'node:assert/strict'
import { test } from 'node:test'
import { readFile } from 'node:fs/promises'
import app from '../app.js'
const data = JSON.parse(await readFile(new URL('../data/infracoes.json', import.meta.url)))
const audit = JSON.parse(await readFile(new URL('../docs/auditoria-enquadramentos-2026-12-19.json', import.meta.url)))
const rows = data.flatMap(a => a.incisos ? a.incisos.map(i => ({ artigo: a.artigo, ...i })) : [a]).filter(a => a.codigo)
const find = (artigo, inciso) => rows.find(i => i.artigo === artigo && i.inciso === inciso)
test('all coded records accounted for in audit; valid types and identifiers', () => {
  assert.equal(rows.length, 238)
  assert.equal(audit.records.length, rows.length)
  const counts = new Map()
  for (const r of rows) {
    assert.match(r.codigo, /^\d{3}-\d{2}$/)
    assert.equal(typeof r.descricao, 'string')
    assert.ok((Number.isFinite(r.valor_multa) && r.valor_multa >= 0) || (r.artigo === 231 && ['V','X'].includes(r.inciso) && r.valor_multa === null))
    assert.ok((Number.isInteger(r.pontos) && r.pontos >= 0 && r.pontos <= 7) || (r.artigo === 231 && r.inciso === 'X' && r.pontos === null))
    counts.set(r.codigo, (counts.get(r.codigo) || 0) + 1)
  }
  assert.equal([...counts.values()].filter(x => x > 1).length, audit.summary.duplicate_codes_after_verified_changes)
})
test('verified legal corrections', () => {
  assert.equal(find(170).valor_multa, 293.47)
  assert.equal(find(170).pontos, 0)
  assert.equal(find(221).pontos, 0)
  assert.equal(find(220,'II').valor_multa, 195.23)
  assert.equal(find(230,'VII').pontos, 0)
  assert.equal(find(244,'VI').valor_multa, 195.23)
})
test('HTTP list, cached list, article, missing article and rate limit headers', async () => {
  const server = app.listen(0, '127.0.0.1')
  await new Promise(resolve => server.once('listening', resolve))
  try {
    const base = 'http://127.0.0.1:' + server.address().port
    const list = await fetch(base+'/infracoes')
    assert.equal(list.status, 200)
    assert.ok(list.headers.get('ratelimit-limit'))
    assert.deepEqual(await list.json(), data)
    assert.deepEqual(await (await fetch(base+'/infracoes')).json(), data)
    const article = await fetch(base+'/infracoes/170')
    assert.equal(article.status, 200)
    assert.equal((await article.json()).valor_multa, 293.47)
    assert.equal((await fetch(base+'/infracoes/999999')).status, 404)
    for (let i=0;i<46;i++) await (await fetch(base+'/infracoes/999999')).text()
    assert.equal((await fetch(base+'/infracoes/999999')).status, 429)
  } finally { server.closeAllConnections(); await new Promise(resolve => server.close(resolve)) }
})

test('MBFT audit: corrected scalar and split codes are consistent with evidence', () => {
  const corrections = audit.records.filter(r => r.verificacao_codigo_mbft?.atual)
  assert.equal(corrections.length, audit.summary.additional_single_code_corrections)
  for (const r of corrections) {
    const row = find(r.artigo, r.inciso ?? undefined)
    assert.equal(row.codigo, r.verificacao_codigo_mbft.atual)
    assert.ok(row.codigo_legado)
    assert.match(r.verificacao_codigo_mbft.fonte, /^https:\/\/www\.gov\.br\//)
    assert.equal(rows.filter(x => x.codigo === row.codigo).length, 1)
  }
  for (const [article, codes] of [[165,['516-91','516-92']],['165-A',['757-91','757-92']],['165-B',['779-00','780-30']]]) {
    const row = find(article)
    assert.equal(row.codigo_status, 'legado_nao_validado')
    assert.equal(row.codigo, row.codigo_legado)
    assert.deepEqual(row.codigos_enquadramento.map(x=>x.codigo), codes)
  }
})

test('additional split groups have unique verified codes and preserve legacy scalars', () => {
  const mapped = audit.records.filter(r=>r.verificacao_codigo_mbft?.codigos)
  assert.equal(mapped.length, audit.summary.additional_split_records_second_batch + 3)
  const codes = new Set()
  for (const r of audit.records) {
    const row = find(r.artigo, r.inciso ?? undefined)
    const evidence = r.verificacao_codigo_mbft
    if (!evidence) continue
    if (evidence.atual) {
      assert.ok(!codes.has(evidence.atual))
      codes.add(evidence.atual)
    } else if (evidence.codigos) {
      assert.equal(row.codigo, row.codigo_legado)
      assert.equal(row.codigo_status, 'legado_nao_validado')
      assert.deepEqual(row.codigos_enquadramento, evidence.codigos)
      for (const c of evidence.codigos) {
        assert.match(c.codigo, /^\d{3}-\d{2}$/)
        assert.ok(!codes.has(c.codigo))
        codes.add(c.codigo)
      }
    }
  }
  assert.deepEqual(find(225,'I').codigos_enquadramento.map(c=>c.codigo), ['645-91','645-92'])
  assert.deepEqual(find(249).codigos_enquadramento.map(c=>c.codigo), ['722-61','722-62'])
})
