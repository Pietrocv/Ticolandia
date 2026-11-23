import {money,settled,totals,type Ledger} from '@/lib/finance';
import DebtCards from './debt-cards';

export default function FinancialOverview({data,scope}:{data:Ledger;scope:string}) {
 const p=data.property;
 const included=data.expenses.filter(e=>!e.excluded);
 const mortgage=included.find(e=>e.id===p?.mortgageId);
 const mortgageRows=mortgage?data.installments.filter(i=>i.expense_id===mortgage.id):[];
 const paidCount=mortgageRows.filter(settled).length;
 const finance=totals(mortgageRows);
 const selected=included.filter(e=>e.id!==p?.mortgageId&&(scope==='all'||e.scope===scope));
 const selectedIds=new Set(selected.map(e=>e.id));
 const spending=totals(data.installments.filter(i=>selectedIds.has(i.expense_id)));
 const groups=[
  {title:'Aquisição da casa',category:'Aquisição e taxas',hint:'Entrada, comissão, cartório e impostos pagos.'},
  {title:'Materiais + equipamentos',category:'Materiais + equipamentos',hint:'Compras, equipamentos e fretes pagos.'},
  {title:'Mão de obra',category:'Mão de obra',hint:'Pagamentos ao pedreiro, incluindo demolição.'},
  {title:'Projetos',category:'Projetos',hint:'Projetos de arquitetura e engenharia pagos.'},
  {title:'Água e luz',category:'Água e luz',hint:'Contas da casa já pagas.'},
 ];
 const known=new Set(groups.map(g=>g.category));
 const cards=groups.map(g=>({...g,ids:new Set(selected.filter(e=>e.category===g.category).map(e=>e.id))}));
 const others=selected.filter(e=>!known.has(e.category));
 if(others.length)cards.push({title:'Outros gastos',category:'Outros',hint:'Demais despesas já pagas.',ids:new Set(others.map(e=>e.id))});
 return <div className="financial-overview">
 {scope!=='reforma'&&p&&mortgage&&<section className="finance-section" aria-labelledby="finance-title">
  <div className="finance-heading"><div><span className="eyebrow">IMÓVEL</span><h2 id="finance-title">Financiamento</h2></div><span className="tag paid">{paidCount} de {mortgageRows.length} pagas</span></div>
  <div className="finance-total"><div><span>Total do financiamento</span><strong>{money(finance.expected)}</strong><p>Soma das prestações pagas e previstas, com os juros cadastrados. Reajustes futuros podem alterar o total.</p></div><div className="installment-counts"><div><strong>{paidCount}</strong><span>parcelas pagas</span></div><div><strong>{mortgageRows.length-paidCount}</strong><span>parcelas restantes</span></div></div></div>
  <div className="finance-progress" role="progressbar" aria-label="Prestações quitadas" aria-valuemin={0} aria-valuemax={mortgageRows.length||1} aria-valuenow={paidCount}><span style={{width:`${mortgageRows.length?paidCount/mortgageRows.length*100:0}%`}}/></div>
  <div className="finance-values"><article className="metric"><div className="metric-top">Já pago no financiamento</div><strong className="green">{money(finance.paid)}</strong><span>Somente prestações do imóvel. A entrada está na aquisição abaixo.</span>{mortgageRows.some(i=>i.settled_unknown)&&<span>Há pagamento quitado com valor ainda a confirmar.</span>}</article><DebtCards data={data} scope="casa" financeOnly/></div>
  <details className="finance-context"><summary>Dados da compra e do parcelamento</summary><p>Arremate: {money(p.price)} · Entrada informada: {money(p.downPayment)} · Principal inicial financiado: {money(p.principal)}.</p><p>Prestações ainda a pagar: {money(finance.balance)}. Esse valor inclui juros previstos e difere do saldo devedor para quitação.</p></details>
 </section>}
 <section className="spending-section" aria-labelledby="spending-title"><div className="spending-heading"><div><span className="eyebrow">VALORES JÁ PAGOS</span><h2 id="spending-title">{scope==='reforma'?'Reforma':scope==='casa'?'Aquisição e contas da casa':'Aquisição da casa e reforma'}</h2><p>Pagamentos realizados, sem as prestações do financiamento.</p></div><div className="spending-total"><span>Total pago nesta seção</span><strong>{money(spending.paid)}</strong></div></div>
 <div className="spending-cards">{cards.filter(g=>g.ids.size).map(g=>{const value=totals(data.installments.filter(i=>g.ids.has(i.expense_id)));return <article className="spending-card" key={g.category}><h3>{g.title}</h3><strong>{money(value.paid)}</strong><p>{g.hint}</p>{value.balance>0&&<span className="spending-balance">Falta pagar: {money(value.balance)}</span>}</article>;})}</div>
 {!selected.length&&<p className="spending-empty">Nenhum gasto cadastrado nesta seleção.</p>}
 </section></div>;
}
