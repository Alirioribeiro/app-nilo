// Imported by Playwright from the Vite dev server only. Never included in production bundles.
import { createUserWithEmailAndPassword, signInWithEmailAndPassword, signOut, sendEmailVerification, applyActionCode, reload } from 'firebase/auth';
import { auth } from '../src/lib/firebase';
function testAuth(){if(!import.meta.env.DEV||import.meta.env.VITE_FIREBASE_PROJECT_ID!=='demo-nilo'||import.meta.env.VITE_FIREBASE_AUTH_EMULATOR_URL!=='http://127.0.0.1:9099'||!auth)throw Error('Fixture exclusiva do emulador.');return auth;}
export async function login(email:string,create:boolean){const a=testAuth();const r=await (create?createUserWithEmailAndPassword:signInWithEmailAndPassword)(a,email,'Nilo-test-password-1');if(create){
  await sendEmailVerification(r.user);
  const response=await fetch('http://127.0.0.1:9099/emulator/v1/projects/demo-nilo/oobCodes');
  if(!response.ok)throw Error('Não foi possível consultar códigos do emulador.');
  const {oobCodes}=await response.json();
  const code=oobCodes.find((c:{email:string;requestType:string;oobCode:string})=>c.email===email&&c.requestType==='VERIFY_EMAIL');
  if(!code)throw Error('Código de verificação não encontrado.');
  await applyActionCode(a,code.oobCode);
  await reload(r.user);
}
if(!r.user.emailVerified)throw Error('Conta de teste sem verificação.');
return {uid:r.user.uid,token:await r.user.getIdToken(true)};}
export async function logout(){await signOut(testAuth());}
