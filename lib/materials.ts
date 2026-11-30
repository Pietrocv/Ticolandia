import {z} from 'zod';
import {validDate,type Expense} from './finance';

export const materialDetailsSchema=z.object({
 items:z.array(z.object({name:z.string().trim().min(1).max(200),quantity:z.string().trim().max(30),unit:z.string().trim().max(30)})).min(1).max(50),
 date:z.string().refine(v=>v===''||validDate(v),'Data inválida'),
});
export type MaterialDetails=z.infer<typeof materialDetailsSchema>;
export function readMaterials(expense:Expense):MaterialDetails {
 if(expense.material_details){try{const result=materialDetailsSchema.safeParse(JSON.parse(expense.material_details));if(result.success)return result.data;}catch{}}
 return {items:[{name:/^materiais\b/i.test(expense.title)?'Material a identificar':expense.title,quantity:'',unit:''}],date:''};
}
