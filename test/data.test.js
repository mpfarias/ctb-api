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
  assert.equal(find(246).pontos, 0)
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
  assert.equal(mapped.length, audit.summary.additional_split_records_second_batch + audit.summary.additional_split_records_third_batch + audit.summary.additional_split_records_fourth_batch + 3)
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

test('third batch: exact legal subdivisions and post-2022 fichas, no legacy ambiguity presented as verified', () => {
  assert.equal(find(215,'I-b').codigo, '617-33')
  assert.deepEqual(find(215,'I-a').codigos_enquadramento.map(c=>c.codigo), ['617-31','617-32'])
  assert.deepEqual(find(250,'I-b').codigos_enquadramento.map(c=>c.codigo), ['724-21','724-22'])
  assert.equal(find(250,'I-d').codigo, '726-90')
  assert.equal(find(250,'I-e').codigo, '772-20')
  assert.deepEqual(find(252,'V (Parágrafo único)').codigos_enquadramento.map(c=>c.codigo), ['763-31','763-32'])
  assert.equal(find(230,'IV').codigo, '658-00')
  assert.equal(find(181,'XX').codigos_enquadramento[0].vigencia_ficha_desde,'2024-10-16')
  assert.equal(find('209-A').codigos_enquadramento[1].vigencia_ficha_desde,'2024-10-16')
  assert.equal(find(235).codigos_enquadramento[2].vigencia_ficha_desde,'2024-01-02')
  assert.equal(find(244,'V').codigos_enquadramento[1].vigencia_ficha_desde,'2026-07-01')
  assert.equal(find(230,'I').codigo,'667-00')
  assert.equal(find(230,'I').codigo_status,'legado_nao_validado')
  assert.equal(find(230,'XIII').codigo,'668-20')
  assert.deepEqual(find(230,'XIII').codigos_enquadramento.map(c=>c.codigo),['667-00'])
  const codes = new Set()
  for (const record of audit.records) {
    const evidence=record.verificacao_codigo_mbft
    const verified=evidence?.atual?[evidence.atual]:evidence?.codigos?.map(c=>c.codigo)??(record.verificacao_codigo_preexistente_mbft?[record.verificacao_codigo_preexistente_mbft.codigo]:[])
    for (const c of verified) {
      assert.ok(!codes.has(c), 'duplicate verified code '+c)
      codes.add(c)
    }
    if(record.verificacao_codigo_preexistente_mbft) assert.equal(find(record.artigo,record.inciso??undefined).codigo,record.verificacao_codigo_preexistente_mbft.codigo)
  }
  assert.equal(codes.size,134+6+144+audit.summary.additional_codes_third_batch+audit.summary.preexisting_codes_confirmed_third_batch+audit.summary.additional_codes_fourth_batch)
})

test('article HTTP responses preserve legacy scalar and expose verified codes without changing existing shape', async () => {
  const {default: isolatedApp} = await import('../app.js?compatibility')
  const server = isolatedApp.listen(0,'127.0.0.1')
  await new Promise(resolve=>server.once('listening',resolve))
  try {
    const base='http://127.0.0.1:'+server.address().port
    const result=await fetch(base+'/infracoes/230')
    assert.equal(result.status,200)
    const article=await result.json()
    assert.ok(Array.isArray(article.incisos))
    const old=article.incisos.find(i=>i.inciso==='I')
    const actual=article.incisos.find(i=>i.inciso==='XIII')
    assert.equal(old.codigo,'667-00')
    assert.equal(old.codigo_status,'legado_nao_validado')
    assert.equal(actual.codigo,'668-20')
    assert.equal(actual.codigos_enquadramento[0].codigo,'667-00')
    const split=await (await fetch(base+'/infracoes/252')).json()
    assert.deepEqual(split.incisos.find(i=>i.inciso==='V (Parágrafo único)').codigos_enquadramento.map(c=>c.codigo),['763-31','763-32'])
  } finally { server.closeAllConnections();await new Promise(resolve=>server.close(resolve)) }
})

test('verified-only code lookup distinguishes legacy conflicts and rejects unknown codes', async () => {
  const {default: isolatedApp}=await import('../app.js?code-lookup')
  const server=isolatedApp.listen(0,'127.0.0.1')
  await new Promise(resolve=>server.once('listening',resolve))
  try {
    const base='http://127.0.0.1:'+server.address().port+'/infracoes/codigo/'
    for (const [code,artigo,inciso] of [['667-00',230,'XIII'],['61733',215,'I-b'],['763-32',252,'V (Parágrafo único)'],['504-50',162,'V'],['773-02','209-A',null],['506-10',163,null],['567-32',183,null],['747-10',218,'III'],['683-13',231,'V'],['719-62',246,null]]) {
      const result=await fetch(base+code)
      assert.equal(result.status,200)
      const body=await result.json()
      assert.equal(body.artigo,artigo)
      assert.equal(body.inciso,inciso)
      assert.ok(body.enquadramento.fonte.startsWith('https://www.gov.br/'))
      assert.equal(body.codigo_enquadramento.replace('-',''),code.replace('-',''))
    }
    assert.equal((await fetch(base+'707-00')).status,404)
    assert.equal((await fetch(base+'999-99')).status,404)
    assert.equal((await fetch(base+'abc')).status,400)
  } finally { server.closeAllConnections();await new Promise(resolve=>server.close(resolve)) }
})

test('verified-only code index refuses inconsistent or duplicate source evidence', async () => {
  const {buildVerifiedIndex}=await import('../controllers/infracao.controller.js')
  const index=buildVerifiedIndex(data,audit)
  assert.equal(Object.keys(index).length,408)
  const duplicate=structuredClone(audit)
  duplicate.records.push(duplicate.records.find(r=>r.verificacao_codigo_mbft?.atual))
  assert.throws(()=>buildVerifiedIndex(data,duplicate),/duplicated/)
  const inconsistent=structuredClone(audit)
  inconsistent.records.find(r=>r.verificacao_codigo_mbft?.atual).verificacao_codigo_mbft.atual='000-00'
  assert.throws(()=>buildVerifiedIndex(data,inconsistent),/mismatch/)
})

test('fourth batch: variable fines and scope are not inferred from legacy scalars', () => {
  assert.equal(audit.summary.verified_codes_total,403)
  assert.equal(audit.summary.existing_coded_rows_without_verified_mapping,7)
  assert.equal(find(163).codigos_enquadramento.length,12)
  assert.equal(find(164).codigos_enquadramento.length,12)
  assert.equal(find(246).pontos,0)
  assert.equal(find(246).codigos_enquadramento.length,10)
  assert.equal(find(231,'V').valor_multa,null)
  assert.equal(find(231,'X').valor_multa,null)
  assert.ok(audit.records.find(r=>r.artigo===163).pendencia_revisao.includes('Multiplicadores'))
  assert.ok(audit.records.filter(r=>r.artigo===254||r.artigo===255).every(r=>r.pendencia_revisao && !r.verificacao_codigo_mbft))
})

test('code-specific fines and nominal points use the official ficha, not the legacy aggregate', async () => {
  const {buildVerifiedIndex} = await import('../controllers/infracao.controller.js')
  const index = buildVerifiedIndex(data, audit)
  const groups = [
    [['506-10','507-01','507-02','511-80','512-61','512-62'],3,7],
    [['508-81','508-82','513-41','513-42'],2,7],
    [['509-60','510-01','510-02','510-03','510-04','777-31','777-32','514-20','515-01','515-02','515-03','515-04','778-11','778-12'],1,7],
    [['715-31','715-32'],1,0],
    [['716-11','716-12'],2,0],
    [['717-01','717-02'],3,0],
    [['718-81','718-82'],4,0],
    [['719-61','719-62'],5,0]
  ]
  assert.equal(audit.summary.code_specific_penalties_verified_2026_12_23,34)
  assert.equal(Object.values(index).filter(x=>x.enquadramento.penalidade_verificada).length,137)
  for (const [codes,multiplier,points] of groups) for (const code of codes) {
    const body=index[code], p=body.enquadramento.penalidade_verificada
    assert.equal(p.gravidade,'gravíssima')
    assert.equal(p.multiplicador_multa,multiplier)
    assert.equal(p.valor_multa,Math.round(29347*multiplier)/100)
    assert.equal(p.pontos_ficha,points)
    assert.equal(p.pontuacao_computavel,points!==0)
    assert.match(body.escopo_verificacao,/valores legados/)
  }
  assert.equal(index['509-60'].infracao.valor_multa,880.41)
  assert.equal(index['509-60'].enquadramento.penalidade_verificada.valor_multa,293.47)
  assert.equal(index['719-62'].infracao.valor_multa,293.47)
  assert.match(index['510-03'].enquadramento.penalidade_verificada.ressalva,/inaplicabilidade/)
  assert.match(index['515-03'].enquadramento.penalidade_verificada.ressalva,/inaplicabilidade/)
})

test('supplemental subdivisions do not inherit caput penalties; historical codes are not indexed', async () => {
  const {buildVerifiedIndex} = await import('../controllers/infracao.controller.js')
  const index=buildVerifiedIndex(data,audit)
  assert.equal(Object.keys(index).length,408)
  assert.equal(index['760-90'].subdivisao,'§1º')
  assert.equal(index['760-90'].infracao.valor_multa,17608.20)
  assert.equal(index['760-90'].enquadramento.penalidade_verificada.reincidencia.valor_multa_reincidencia,35216.40)
  assert.equal(index['761-71'].enquadramento.penalidade_verificada.reincidencia.valor_multa_reincidencia,11738.80)
  assert.equal(index['606-85'].infracao.valor_multa,195.23)
  assert.equal(index['606-85'].infracao.pontos,5)
  assert.match(index['606-85'].subdivisao,/13\.103/)
  assert.equal(index['641-60'].infracao.valor_multa,130.16)
  assert.equal(index['641-60'].enquadramento.penalidade_verificada.pontuacao_computavel,false)
  assert.equal(index['640-80'].infracao.codigo,'640-80')
  for(const code of ['712-92','712-93']) {
    assert.equal(index[code].subdivisao,'§2º')
    assert.equal(index[code].infracao.valor_multa,130.16)
    assert.equal(index[code].infracao.pontos,4)
  }
  for (const row of rows.filter(r=>[254,255].includes(r.artigo))) {
    assert.equal(row.codigo_status,'legado_nao_validado')
    assert.equal(row.referencia_historica.status,'referencia_historica_aplicabilidade_nao_confirmada')
    for (const c of row.referencia_historica.codigos_tabela_2022) assert.ok(!Object.hasOwn(index,c))
  }
  const bad=structuredClone(data)
  bad.find(r=>r.artigo==='253-A').enquadramentos_adicionais[0].penalidade_verificada.valor_multa=1
  assert.throws(()=>buildVerifiedIndex(bad,audit),/Supplemental audit mismatch/)
  const missing=structuredClone(audit); missing.enquadramentos_adicionais.pop()
  assert.throws(()=>buildVerifiedIndex(data,missing),/without audit/)
  const duplicate=structuredClone(audit);duplicate.enquadramentos_adicionais.push(duplicate.enquadramentos_adicionais[0])
  assert.throws(()=>buildVerifiedIndex(data,duplicate),/Supplemental audit mismatch/)
})

test('weight penalty metadata distinguishes fixed CMT fines from conditional excess-weight fines', async()=>{
  const {buildVerifiedIndex}=await import('../controllers/infracao.controller.js')
  const index=buildVerifiedIndex(data,audit)
  for(const [code,value,points] of [['688-20',130.16,4],['689-00',195.23,5]]) {
    const p=index[code].enquadramento.penalidade_verificada
    assert.equal(p.valor_multa,value);assert.equal(p.pontos_ficha,points)
    assert.equal(index[code].infracao.valor_multa,null)
  }
  const cmt=index['690-40'].enquadramento.penalidade_verificada
  assert.equal(cmt.valor_multa,null)
  assert.equal(cmt.valor_por_fracao,293.47)
  assert.equal(cmt.unidade_fracao_kg,500)
  assert.equal(cmt.pontos_ficha,7)
  assert.equal(index['690-40'].infracao.valor_multa,null)
  for(const code of ['683-11','683-12','683-13']){
    const p=index[code].enquadramento.penalidade_verificada
    assert.equal(p.valor_multa,null);assert.equal(p.valor_base_multa,130.16)
    assert.equal(p.pontuacao_condicional,true);assert.equal(p.unidade_acrescimo_kg,200)
    assert.deepEqual(p.faixas_acrescimo.map(f=>f.valor_por_unidade),[5.32,10.64,21.28,31.92,42.56,53.20])
    assert.match(p.ressalva,/5001 kg/)
    assert.match(p.amparo_regulamentar,/art\. 57/)
    assert.match(p.metodologia,/multa-base uma vez/)
  }
})

test('HTTP supplemental query preserves article route legacy shapes', async () => {
  const {default: isolatedApp}=await import('../app.js?supplemental')
  const server=isolatedApp.listen(0,'127.0.0.1')
  await new Promise(resolve=>server.once('listening',resolve))
  try {
    const base='http://127.0.0.1:'+server.address().port+'/infracoes/'
    const placas=await fetch(base+'codigo/64160')
    assert.equal(placas.status,200)
    assert.equal((await placas.json()).subdivisao,'Parágrafo único')
    const extra=await fetch(base+'codigo/76090')
    assert.equal(extra.status,200);assert.equal((await extra.json()).infracao.valor_multa,17608.20)
    const article=await (await fetch(base+'253-A')).json()
    assert.equal(article.codigo,'706-20');assert.equal(article.valor_multa,5869.4)
    assert.equal(article.enquadramentos_adicionais[0].codigo,'760-90')
    assert.equal((await fetch(base+'codigo/738-20')).status,404)
  } finally {server.closeAllConnections();await new Promise(resolve=>server.close(resolve))}
})

test('amended 2026 alcohol and refusal fichas expose verified fine, recurrence and non-computable points', async () => {
  const {buildVerifiedIndex}=await import('../controllers/infracao.controller.js')
  const index=buildVerifiedIndex(data,audit)
  assert.equal(audit.summary.code_specific_penalties_verified_2026_12_26,4)
  for(const [code,article,page] of [['516-91',165,12],['516-92',165,15],['757-91','165-A',17],['757-92','165-A',19]]) {
    const row=index[code], entry=row.enquadramento, p=entry.penalidade_verificada
    assert.equal(row.artigo,article)
    assert.equal(entry.pagina_pdf,page)
    assert.equal(entry.vigencia_ficha_desde,'2026-10-17')
    assert.equal(p.gravidade,'gravíssima')
    assert.equal(p.multiplicador_multa,10)
    assert.equal(p.valor_multa,2934.7)
    assert.equal(p.pontos_ficha,0)
    assert.equal(p.pontuacao_computavel,false)
    assert.equal(p.suspensao_meses,12)
    assert.equal(p.reincidencia.periodo_meses,12)
    assert.equal(p.reincidencia.multiplicador,2)
    assert.equal(p.reincidencia.valor_multa_reincidencia,5869.4)
    assert.equal(row.infracao.valor_multa,2934.7)
  }
  assert.equal(find(165).codigo,'516-03')
  assert.equal(find('165-A').codigo,'516-04')
  assert.equal(index['757-90'],undefined)
})

test('event organizers and drivers retain separate verified ficha penalties; art. 170 conflict is explicit', async () => {
  const {buildVerifiedIndex}=await import('../controllers/infracao.controller.js')
  const index=buildVerifiedIndex(data,audit)
  assert.equal(audit.summary.code_specific_penalties_verified_2026_12_27,8)
  for(const code of ['525-81','525-82','525-83','526-61','526-62','526-63','527-41','527-42']) {
    const row=index[code], p=row.enquadramento.penalidade_verificada
    const promoter=code.startsWith('525-')
    assert.equal(p.valor_multa,2934.7)
    assert.equal(p.multiplicador_multa,10)
    assert.equal(p.pontos_ficha,0)
    assert.equal(p.pontuacao_computavel,false)
    assert.equal(p.reincidencia.valor_multa_reincidencia,5869.4)
    assert.equal(p.reincidencia.periodo_meses,12)
    assert.equal(p.suspensao_prevista_na_ficha,!promoter)
    assert.equal(p.suspensao_meses,undefined)
  }
  for(const code of ['521-51','521-52']) {
    const row=index[code], c=row.enquadramento.divergencia_pontuacao
    assert.equal(c.pontos_ficha,7)
    assert.equal(c.pontuacao_computavel_pelo_ctb,false)
    assert.equal(row.infracao.pontos,0)
    assert.equal(row.enquadramento.penalidade_verificada,undefined)
  }
  assert.equal(find(174).codigo,'516-50')
  assert.equal(find(175).codigo,'516-60')
})

test('ordinary split-code penalties are verified independently of legacy scalar identifiers', async () => {
  const {buildVerifiedIndex}=await import('../controllers/infracao.controller.js')
  const index=buildVerifiedIndex(data,audit)
  assert.equal(audit.summary.code_specific_penalties_verified_2026_12_28,19)
  const groups=[
    [167,['518-51','518-52'],'grave',1,195.23,5],
    [171,['522-31','522-32'],'média',1,130.16,4],
    [172,['523-11','523-12'],'média',1,130.16,4],
    [189,['577-01','577-02','577-03','577-04','577-05'],'gravíssima',1,293.47,7],
    [193,['581-91','581-92','581-93','581-94','581-95','581-96','581-97','581-98'],'gravíssima',3,880.41,7],
  ]
  for(const [article,codes,gravity,multiplier,value,points] of groups) for(const code of codes) {
    const row=index[code], p=row.enquadramento.penalidade_verificada
    assert.equal(row.artigo,article)
    assert.equal(p.gravidade,gravity)
    assert.equal(p.multiplicador_multa,multiplier)
    assert.equal(p.valor_multa,value)
    assert.equal(p.pontos_ficha,points)
    assert.equal(p.pontuacao_computavel,true)
    assert.equal(p.reincidencia,undefined)
  }
  assert.equal(find(167).codigo,'518-00')
  assert.equal(find(193).codigo,'583-00')
})

test('split overtaking codes distinguish Article 203 recurrence from Article 202', async () => {
  const {buildVerifiedIndex}=await import('../controllers/infracao.controller.js')
  const index=buildVerifiedIndex(data,audit)
  assert.equal(audit.summary.code_specific_penalties_verified_2026_12_29,11)
  for(const [article,codes] of [[202,['591-61','591-62']],[203,['592-41','592-42','594-01','594-02','594-03','595-91','595-92','595-93','595-94']]]) {
    for(const code of codes) {
      const row=index[code], p=row.enquadramento.penalidade_verificada
      assert.equal(row.artigo,article)
      assert.equal(p.gravidade,'gravíssima')
      assert.equal(p.multiplicador_multa,5)
      assert.equal(p.valor_multa,1467.35)
      assert.equal(p.pontos_ficha,7)
      assert.equal(p.pontuacao_computavel,true)
      if(article===203) {
        assert.equal(p.reincidencia.periodo_meses,12)
        assert.equal(p.reincidencia.multiplicador,2)
        assert.equal(p.reincidencia.valor_multa_reincidencia,2934.70)
      } else assert.equal(p.reincidencia,undefined)
      assert.equal(row.infracao.valor_multa,1467.35)
    }
  }
  assert.equal(find(202,'II').codigo,'546-63')
  assert.equal(find(203,'I').codigo,'546-64')
})

test('ordinary signaling, lane positioning, turning and queue overtaking penalties preserve legacy records', async () => {
  const {buildVerifiedIndex}=await import('../controllers/infracao.controller.js')
  const index=buildVerifiedIndex(data,audit)
  assert.equal(audit.summary.code_specific_penalties_verified_2026_12_30,12)
  for(const [article,codes,gravity,value,points] of [
    [196,['584-31','584-32','584-33','584-34'],'grave',195.23,5],
    [197,['585-11','585-12'],'média',130.16,4],
    [207,['604-11','604-12'],'grave',195.23,5],
    [211,['608-41','608-42','608-43','608-44'],'grave',195.23,5]
  ]) for(const code of codes) {
    const row=index[code], p=row.enquadramento.penalidade_verificada
    assert.equal(row.artigo,article)
    assert.equal(p.gravidade,gravity)
    assert.equal(p.multiplicador_multa,1)
    assert.equal(p.valor_multa,value)
    assert.equal(p.pontos_ficha,points)
    assert.equal(p.pontuacao_computavel,true)
    assert.equal(p.reincidencia,undefined)
    assert.equal(row.infracao.valor_multa,value)
    assert.equal(row.infracao.pontos,points)
    assert.equal(row.infracao.codigo,find(article).codigo)
  }
  assert.equal(find(196).codigo,'545-62')
})

test('return maneuver and right-of-way split penalties preserve legacy identifiers', async () => {
  const {buildVerifiedIndex}=await import('../controllers/infracao.controller.js')
  const index=buildVerifiedIndex(data,audit)
  assert.equal(audit.summary.code_specific_penalties_verified_2026_12_31,13)
  for(const [article,inciso,codes,legacy,gravity,value,points] of [
    [206,'II',['600-91','600-92','600-93','600-94','600-95'],'556-21','gravíssima',293.47,7],
    [206,'III',['601-71','601-72','601-73','601-74','601-75','601-76'],'556-31','gravíssima',293.47,7],
    [215,'I-a',['617-31','617-32'],'570-00','grave',195.23,5]
  ]) for(const code of codes) {
    const row=index[code], p=row.enquadramento.penalidade_verificada
    assert.equal(row.artigo,article)
    assert.equal(row.infracao.inciso,inciso)
    assert.equal(row.infracao.codigo,legacy)
    assert.equal(p.gravidade,gravity)
    assert.equal(p.multiplicador_multa,1)
    assert.equal(p.valor_multa,value)
    assert.equal(p.pontos_ficha,points)
    assert.equal(p.pontuacao_computavel,true)
    assert.equal(p.reincidencia,undefined)
    assert.equal(row.infracao.valor_multa,value)
    assert.equal(row.infracao.pontos,points)
  }
})

test('speed reduction, lighting and roadside signaling split penalties preserve legacy compatibility', async () => {
  const {buildVerifiedIndex}=await import('../controllers/infracao.controller.js')
  const index=buildVerifiedIndex(data,audit)
  assert.equal(audit.summary.code_specific_penalties_verified_2027_01_01,10)
  for(const [article,inciso,codes,legacy,gravity,value,points] of [
    [220,'III',['628-91','628-92'],'745-30','grave',195.23,5],
    [220,'XIV',['639-41','639-42','639-43','639-44'],'746-40','gravíssima',293.47,7],
    [223,null,['643-21','643-22'],'705-00','grave',195.23,5],
    [225,'I',['645-91','645-92'],'707-00','grave',195.23,5]
  ]) for(const code of codes) {
    const row=index[code], p=row.enquadramento.penalidade_verificada
    assert.equal(row.artigo,article)
    assert.equal(row.infracao.inciso??null,inciso)
    assert.equal(row.infracao.codigo,legacy)
    assert.equal(p.gravidade,gravity)
    assert.equal(p.multiplicador_multa,1)
    assert.equal(p.valor_multa,value)
    assert.equal(p.pontos_ficha,points)
    assert.equal(p.pontuacao_computavel,true)
    assert.equal(p.reincidencia,undefined)
    assert.equal(row.infracao.valor_multa,value)
    assert.equal(row.infracao.pontos,points)
    if(article===223)assert.equal(row.infracao.medida_administrativa,'retenção do veículo para regularização')
  }
  assert.equal(index['645-91'].artigo,225)
  assert.equal(index['722-61'].artigo,249)
  assert.equal(index['645-91'].infracao.codigo,index['722-61'].infracao.codigo)
  assert.equal(index['707-00'],undefined)
})

test('stopping violation split penalties preserve legacy identifiers and no administrative measure', async () => {
  const {buildVerifiedIndex}=await import('../controllers/infracao.controller.js')
  const index=buildVerifiedIndex(data,audit)
  assert.equal(audit.summary.code_specific_penalties_verified_2027_01_02,12)
  for(const [inciso,codes,legacy,gravity,value,points] of [
    ['V',['561-41','561-42','561-43','561-44'],'567-71','grave',195.23,5],
    ['VI',['562-21','562-22','562-23','562-24','562-25'],'568-51','leve',88.38,3],
    ['VIII',['564-91','564-92','564-93'],'570-08','média',130.16,4]
  ]) for(const code of codes) {
    const row=index[code], p=row.enquadramento.penalidade_verificada
    assert.equal(row.artigo,182)
    assert.equal(row.infracao.inciso,inciso)
    assert.equal(row.infracao.codigo,legacy)
    assert.equal(p.gravidade,gravity)
    assert.equal(p.multiplicador_multa,1)
    assert.equal(p.valor_multa,value)
    assert.equal(p.pontos_ficha,points)
    assert.equal(p.pontuacao_computavel,true)
    assert.equal(p.reincidencia,undefined)
    assert.equal(row.infracao.valor_multa,value)
    assert.equal(row.infracao.pontos,points)
    assert.equal(row.infracao.medida_administrativa,null)
  }
})
