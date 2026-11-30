import {database,owner,failure,InputError,textField} from '@/lib/server';
import {materialDetailsSchema} from '@/lib/materials';

export async function PATCH(request:Request){try{
 const user=await owner(request),b=await request.json() as {id:unknown;previous?:unknown;details:unknown};
 const id=textField(b.id,120),previous=textField(b.previous??'',30000);
 const parsed=materialDetailsSchema.safeParse(b.details);
 if(!parsed.success)throw new InputError('Informe ao menos um material e confira os campos e a data.');
 const result=await database().prepare('UPDATE expenses SET material_details=? WHERE id=? AND owner=? AND category=? AND material_details=?').bind(JSON.stringify(parsed.data),id,user,'Materiais + equipamentos',previous).run();
 if(result.meta.changes===0)throw new InputError('Este lançamento mudou ou não está disponível. Atualize a página e tente novamente.',409);
 return Response.json({ok:true});
}catch(e){return failure(e);}}
