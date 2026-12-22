const firebaseConfig = { apiKey:"AIzaSyA6erK9vjdS543Hq3a7O67QeaaSlm_W4rQ", authDomain:"qr-code-4e32c.firebaseapp.com", projectId:"qr-code-4e32c", storageBucket:"qr-code-4e32c.firebasestorage.app", messagingSenderId:"207121543512", appId:"1:207121543512:web:5e83decebf4ee9ffaa352d" };
import {initializeApp} from 'https://www.gstatic.com/firebasejs/11.10.0/firebase-app.js';
import {getAuth,onAuthStateChanged,signInWithEmailAndPassword,createUserWithEmailAndPassword,sendEmailVerification,sendPasswordResetEmail,signOut,updateProfile} from 'https://www.gstatic.com/firebasejs/11.10.0/firebase-auth.js';
const app=initializeApp(firebaseConfig);
const auth=getAuth(app);
auth.languageCode='en';
export function subscribe(fn){return onAuthStateChanged(auth,fn)}
export const login=(email,password)=>signInWithEmailAndPassword(auth,email,password);
export const forgot=email=>sendPasswordResetEmail(auth,email);
export const logout=()=>signOut(auth);
export const verify=()=>sendEmailVerification(auth.currentUser);
export async function signup(email,password,name){
  const {user}=await createUserWithEmailAndPassword(auth,email,password);
  if(name)await updateProfile(user,{displayName:name});
  await sendEmailVerification(user);
}
export async function storage(user){
  const f=await import('https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore-lite.js');
  const db=f.getFirestore(app);
  const uid=user.uid;
  const check=()=>{
    if(auth.currentUser?.uid!==uid)throw new Error('Your session changed. Sign in again.');
  };
  check();
  // A fresh rules deployment grants only the named readiness read. Reject test mode.
  const probe=id=>f.getDoc(f.doc(db,'users',uid,'qrSetup',id));
  try {
    await probe('dawnV1');
    let denied=false;
    try{await probe('locked')}catch(e){if(e.code!=='permission-denied')throw e;denied=true}
    if(!denied)throw new Error('Cloud access is too broad. Ask the site owner to publish the QR Code rules.');
  }catch(e){
    if(['permission-denied','not-found','failed-precondition'].includes(e.code))throw new Error('Cloud storage is not ready. The site owner must check the default database in Firebase Console → Firestore Database and publish firestore.rules. No code was saved.');
    throw e;
  }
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
