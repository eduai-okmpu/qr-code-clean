const firebaseConfig = { apiKey:"AIzaSyA6erK9vjdS543Hq3a7O67QeaaSlm_W4rQ", authDomain:"qr-code-4e32c.firebaseapp.com", projectId:"qr-code-4e32c", storageBucket:"qr-code-4e32c.firebasestorage.app", messagingSenderId:"207121543512", appId:"1:207121543512:web:5e83decebf4ee9ffaa352d" };
import {initializeApp} from 'https://www.gstatic.com/firebasejs/11.10.0/firebase-app.js';
import {getAuth,signInWithEmailAndPassword,sendEmailVerification,sendPasswordResetEmail,signOut,setPersistence,browserSessionPersistence,onAuthStateChanged} from 'https://www.gstatic.com/firebasejs/11.10.0/firebase-auth.js';
const app=initializeApp(firebaseConfig);
const auth=getAuth(app);
auth.languageCode='en';
export const forgot=email=>sendPasswordResetEmail(auth,email);
export const logout=()=>signOut(auth);
export const verify=()=>sendEmailVerification(auth.currentUser);
const denied=()=>new Error('Owner access is unavailable. Check the owner account and Firestore setup.');
export async function restore(onExit){
  await setPersistence(auth,browserSessionPersistence);
  onAuthStateChanged(auth,u=>{if(!u)onExit()});
  if(!auth.currentUser)return null;
  return authorize(auth.currentUser);
}
export async function login(email,password){
  const {user}=await signInWithEmailAndPassword(auth,email,password);
  return authorize(user);
}
async function authorize(user){
  try{
    await ownerStore(user);
    return user;
  }catch(e){
    if(auth.currentUser?.uid===user.uid)await logout();
    throw e;
  }
}
// Access is granted by the deployed rules. The browser cannot create or edit the owner record.
async function ownerStore(user){
  const f=await import('https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore-lite.js');
  const db=f.getFirestore(app);
  if(!user?.uid||user.uid!==auth.currentUser?.uid)throw denied();
  try{
    const owner=await f.getDoc(f.doc(db,'access','owner'));
    if(!owner.exists()||owner.data().uid!==user.uid)throw denied();
    let locked=false;
    try{await f.getDoc(f.doc(db,'access','locked'))}
    catch(e){if(e.code!=='permission-denied')throw e;locked=true}
    if(!locked||auth.currentUser?.uid!==user.uid)throw denied();
  }catch(e){
    if(['permission-denied','not-found','failed-precondition'].includes(e.code))throw denied();
    throw e;
  }
  return {f,db};
}
export async function storage(user){
  const {f,db}=await ownerStore(user);
  if(!user.emailVerified)throw new Error('Verify your email in Account before opening your codes.');
  const uid=user.uid;
  const check=()=>{
    if(auth.currentUser?.uid!==uid)throw new Error('Your session changed. Sign in again.');
  };
  const path=f.collection(db,'users',uid,'codes');
  return {
    async list(){
      check();
      const snap=await f.getDocs(path);check();
      return snap.docs.map(d=>({...d.data(),id:d.id})).sort((a,b)=>b.updatedAt.toMillis()-a.updatedAt.toMillis());
    },
    async put(item){
      check();
      const {id,name,values,style,type,format}=item;
      const ref=id?f.doc(path,id):f.doc(path);
      const data={uid,name,values,style,type,format,updatedAt:f.serverTimestamp()};
      if(id)await f.updateDoc(ref,data);
      else await f.setDoc(ref,{...data,createdAt:f.serverTimestamp()});
      check();return ref.id;
    },
    async remove(id){check();await f.deleteDoc(f.doc(path,id));check()}
  };
}
