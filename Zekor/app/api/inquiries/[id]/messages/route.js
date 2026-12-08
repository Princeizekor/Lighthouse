import { z } from "zod";
import { db } from "../../../../../lib/db.js";
import { requireVerifiedUser } from "../../../../../lib/auth.js";
import { ensureSameOrigin,errorResponse,json,readJson } from "../../../../../lib/http.js";

export const runtime="nodejs";
const schema=z.object({body:z.string().trim().min(2).max(1200)}).strict();

export async function POST(request,context){
  try{
    ensureSameOrigin(request);
    const user=await requireVerifiedUser();
    const {id}=await context.params;
    const {body}=schema.parse(await readJson(request));
    const match=await db.query(`SELECT i.id,i.sender_id,l.owner_id FROM inquiries i JOIN listings l ON l.id=i.listing_id WHERE i.id=$1`,[id]);
    const row=match.rows[0];
    if(!row)return json({error:"Conversation not found."},404);
    if(row.sender_id!==user.id&&row.owner_id!==user.id)return json({error:"You don’t have access to this conversation."},403);
    const result=await db.query(`INSERT INTO inquiry_messages (inquiry_id,author_id,body) VALUES ($1,$2,$3) RETURNING id,body,author_id,sent_at`,[id,user.id,body]);
    await db.query(`UPDATE inquiries SET status='replied' WHERE id=$1`,[id]);
    return json({message:result.rows[0]},201);
  }catch(error){
    if(error?.name==="ZodError")return json({error:error.issues[0]?.message||"Invalid message."},400);
    return errorResponse(error);
  }
}
