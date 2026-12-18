// Pass a Supabase JS v2 createClient and the project's public browser credentials.
export function artistAccount(createClient,url,key) {
 if(!/^https:\/\/[a-z0-9]+\.supabase\.co$/.test(url)||!key?.startsWith('sb_publishable_')) throw Error('Missing project URL or publishable key')
 const db=createClient(url,key)
 async function checked(operation){
   const {data,error}=await operation
   if(error)throw error
   return data
 }
 return {
   register:(email,password)=>checked(db.auth.signUp({email,password})),
   login:(email,password)=>checked(db.auth.signInWithPassword({email,password})),
   logout:()=>checked(db.auth.signOut()),
   observe:fn=>db.auth.onAuthStateChange(fn).data.subscription,
   list:()=>checked(db.from('murals').select('*').order('created_at',{ascending:false})),
   save:(title,layout)=>checked(db.from('murals').insert({title,layout}).select().single()),
   tier:async()=> (await checked(db.from('memberships').select('tier').maybeSingle()))?.tier??'sketch'
 }
}