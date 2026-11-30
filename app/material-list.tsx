'use client';
import {useState} from 'react';
import {Dialog,DialogContent,DialogTitle,DialogDescription} from '@/components/ui/dialog';
import {readMaterials,type MaterialDetails} from '@/lib/materials';
import {money,totals,dateLabel,csvCell,type Ledger,type Expense} from '@/lib/finance';

export default function MaterialList({data,onRefresh,onOpen}:{data:Ledger;onRefresh:()=>Promise<void>;onOpen:(id:string)=>void}){
 const [query,setQuery]=useState(''),[pendingOnly,setPendingOnly]=useState(false),[editing,setEditing]=useState<Expense|null>(null),[draft,setDraft]=useState<MaterialDetails>({items:[],date:''}),[busy,setBusy]=useState(false),[error,setError]=useState(''),[notice,setNotice]=useState('');
 const purchases=data.expenses.filter(e=>e.category==='Materiais + equipamentos'&&!e.excluded).map(e=>{
  const details=readMaterials(e),rows=data.installments.filter(i=>i.expense_id===e.id);
  const dates=[...new Set(rows.map(i=>i.paid_date).filter((d):d is string=>!!d))].sort();
  return {e,details,rows,value:totals(rows),dates,pending:details.items.some(i=>i.name==='Material a identificar'||!i.quantity)};
 });
 const search=query.trim().toLocaleLowerCase('pt-BR');
 const visible=purchases.filter(p=>(!pendingOnly||p.pending)&&[p.e.title,p.e.supplier,...p.details.items.map(i=>i.name)].join(' ').toLocaleLowerCase('pt-BR').includes(search));
 const total=visible.reduce((s,p)=>s+p.value.expected,0),paid=visible.reduce((s,p)=>s+p.value.paid,0);
 function edit(e:Expense){setDraft(readMaterials(e));setEditing(e);setError('');setNotice('');}
 function update(index:number,key:'name'|'quantity'|'unit',value:string){setDraft(d=>({...d,items:d.items.map((item,i)=>i===index?{...item,[key]:value}:item)}));}
 async function save(ev:React.FormEvent){ev.preventDefault();if(!editing)return;setBusy(true);setError('');try{
  const response=await fetch('/api/materials',{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({id:editing.id,previous:editing.material_details||'',details:draft})});
  const result=await response.json() as {error?:string};if(!response.ok)throw new Error(result.error||'Não foi possível salvar.');
  setEditing(null);setNotice('Materiais salvos. O valor da compra não foi alterado.');
  try{await onRefresh();}catch{setNotice('Materiais salvos. Recarregue a página para ver a atualização.');}
 }catch(e){setError((e as Error).message);}finally{setBusy(false);}}
 function exportList(){const rows:unknown[][]=[['Compra','Material / equipamento / serviço','Quantidade','Unidade','Fornecedor','Data da compra','Datas dos pagamentos','Valor da compra (R$)','Pago (R$)']];
  visible.forEach(p=>p.details.items.forEach((i,index)=>rows.push([p.e.title,i.name,i.quantity,i.unit,p.e.supplier,p.details.date?dateLabel(p.details.date):'',p.dates.map(dateLabel).join(', '),index===0?(p.value.expected/100).toFixed(2).replace('.',','):'',index===0?(p.value.paid/100).toFixed(2).replace('.',','):''])));
  const url=URL.createObjectURL(new Blob(['\uFEFF'+rows.map(r=>r.map(csvCell).join(';')).join('\r\n')],{type:'text/csv;charset=utf-8;'}));const link=document.createElement('a');link.href=url;link.download='ticolandia-materiais.csv';link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
 }
 return <section className="materials-page">
  <p className="materials-intro">Materiais, equipamentos e serviços da categoria “Materiais + equipamentos”. Cada compra aparece uma vez, com seus itens e o valor total. Quantidades não informadas ficam em aberto.</p>
  {notice&&<p className="alert success" role="status">{notice}</p>}
  <div className="materials-toolbar"><label>Buscar material ou fornecedor<input type="search" value={query} onChange={e=>setQuery(e.target.value)} placeholder="Ex.: telhado, parafusos, Kalu"/></label><label className="materials-check"><input type="checkbox" checked={pendingOnly} onChange={e=>setPendingOnly(e.target.checked)}/>Somente itens a detalhar</label><button className="button secondary" onClick={exportList}>Exportar lista</button></div>
  <div className="materials-totals"><span><b>{visible.length}</b> compras na lista</span><span>Valor das compras <b>{money(total)}</b></span><span>Já pago <b>{money(paid)}</b></span></div>
  <div className="materials-purchases">{visible.map(p=><article className="materials-purchase" key={p.e.id}>
   <header><div><h2>{p.e.title}</h2><p>{p.e.supplier||'Fornecedor não informado'}</p></div><div className="materials-price"><strong>{money(p.value.expected)}</strong><span>Total da compra</span></div></header>
   <table className="materials-table"><thead><tr><th>Material / item</th><th>Quantidade</th></tr></thead><tbody>{p.details.items.map((i,index)=><tr key={index}><td>{i.name}{i.name==='Material a identificar'&&<small>O comprovante não detalha os produtos.</small>}</td><td>{i.quantity?`${i.quantity}${i.unit?' '+i.unit:''}`:'Não informada'}</td></tr>)}</tbody></table>
   <div className="materials-meta"><span>{p.details.date?'Compra: '+dateLabel(p.details.date):'Data da compra não informada'}</span><span>{p.dates.length?'Pagamento: '+p.dates.map(dateLabel).join(', '):'Data do pagamento não informada'}</span><span>Pago: {money(p.value.paid)}{p.value.balance>0?' · Falta: '+money(p.value.balance):''}</span></div>
   <footer><button className="button secondary" onClick={()=>edit(p.e)}>Detalhar materiais</button><button className="text-button" onClick={()=>onOpen(p.e.id)}>Ver gasto e comprovantes</button></footer>
  </article>)}</div>
  {!visible.length&&<div className="empty-state"><h2>Nenhuma compra encontrada</h2><p>{purchases.length?'Ajuste a busca ou o filtro.':'Cadastre um gasto em Materiais + equipamentos para começar.'}</p></div>}
  <Dialog open={!!editing} onOpenChange={v=>{if(!v&&!busy)setEditing(null);}}><DialogContent className="app-dialog materials-dialog" showCloseButton={!busy}><DialogTitle>Detalhar materiais</DialogTitle><DialogDescription>{editing?.title}. Liste os produtos da compra; o valor financeiro será mantido.</DialogDescription><form onSubmit={save}><fieldset disabled={busy}>
   {error&&<div role="alert" className="alert error">{error}</div>}
   <label>Data da compra (se souber)<input type="date" value={draft.date} onChange={e=>setDraft(d=>({...d,date:e.target.value}))}/></label>
   {draft.items.map((item,index)=><div className="material-edit-item" key={index}><label>Material / equipamento / serviço<input required maxLength={200} aria-label={`Material ${index+1}`} value={item.name} onChange={e=>update(index,'name',e.target.value)}/></label><div className="form-grid"><label>Quantidade<input maxLength={30} aria-label={`Quantidade ${index+1}`} placeholder="Ex.: 20" value={item.quantity} onChange={e=>update(index,'quantity',e.target.value)}/></label><label>Unidade<input maxLength={30} aria-label={`Unidade ${index+1}`} placeholder="Ex.: sacos, m², un." value={item.unit} onChange={e=>update(index,'unit',e.target.value)}/></label></div>{draft.items.length>1&&<button className="text-button" type="button" onClick={()=>setDraft(d=>({...d,items:d.items.filter((_,i)=>i!==index)}))}>Remover item {index+1}</button>}</div>)}
   <button className="button secondary" type="button" disabled={draft.items.length>=50} onClick={()=>setDraft(d=>({...d,items:[...d.items,{name:'',quantity:'',unit:''}]}))}>Adicionar item à compra</button><p className="form-hint">Deixe a quantidade vazia quando não souber. O valor pertence à compra inteira; não é repetido para cada item.</p><div className="form-footer"><button type="button" className="button secondary" onClick={()=>setEditing(null)}>Cancelar</button><button className="button primary" type="submit">{busy?'Salvando…':'Salvar materiais'}</button></div>
  </fieldset></form></DialogContent></Dialog>
 </section>;
}
