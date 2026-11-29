// Imported by Playwright from the Vite dev server only. Never included in production bundles.
import { createUserWithEmailAndPassword, signInWithEmailAndPassword, signOut } from 'firebase/auth';
import { auth } from '../src/lib/firebase';
function testAuth(){if(!import.meta.env.DEV||import.meta.env.VITE_FIREBASE_PROJECT_ID!=='demo-nilo'||import.meta.env.VITE_FIREBASE_AUTH_EMULATOR_URL!=='http://127.0.0.1:9099'||!auth)throw Error('Fixture exclusiva do emulador.');return auth;}
export async function login(email:string,create:boolean){const a=testAuth();const r=await (create?createUserWithEmailAndPassword:signInWithEmailAndPassword)(a,email,'Nilo-test-password-1');return {uid:r.user.uid,token:await r.user.getIdToken()};}
export async function logout(){await signOut(testAuth());}
